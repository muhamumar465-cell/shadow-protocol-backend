// Mission results, reward distribution, achievements and progression.
// All writes use the existing action transaction so a clear is applied atomically.
import { findMissionRows } from "../missionService.js";
import { eq, and, sql } from "drizzle-orm";
import {
  achievements,
  playerAchievements,
  missionResults,
  playerMissions,
  users,
  missions
} from "../../db/schema.js";
import { calculateLevel } from "../../utils/missionUtils.js";
import { gameBalance } from "../../data/data.js";
import { getTutorialResult, tutorialCompletionResponse } from "./tutorialTurnService.js";
import { getMission1Result, mission1CompletionResponse } from "./missionOneTurnService.js";

// Finish a validated terminal turn using the transaction supplied by missionActions.
// Attempt closure, result, rewards and unlocks commit together before returning the response.
export const finishMissionAttempt = async (tx, mission, nextState, outcome) => {
  const { user_id: userId, attempt_id: attemptId, mission_id: missionId } = mission;

  // Select the mission-specific result and response format.
  let completion;
  if (missionId === 0) {
    completion = {
      result: outcome === "victory" ? getTutorialResult(nextState) : null,
      firstClearAchievementCode: "first_steps",
      nextMissionId: 1,
      formatResponse: tutorialCompletionResponse
    };
  } else if (missionId === 1 && outcome === "victory") {
    completion = {
      result: getMission1Result(nextState),
      firstClearAchievementCode: "city_protector",
      nextMissionId: 2,
      achievementCodes: ["guardian"],
      formatResponse: mission1CompletionResponse
    };
  } else {
    return { status: "mission_outcome_pending", outcome, state: nextState };
  }

  const firstClear = mission.completion_count === 0;
  const optionalBonusEarned = outcome === "victory" && missionId > 0 &&
    completion.result.optional_objective_met === 1 && mission.optional_bonus_claimed === 0;
  // 1. Close the attempt so the player can start another run.
  // Increase permanent completion count and claim the optional bonus only on victory.
  const clearedAttempt = {
    attempt_status: "available",
    attempt_id: null,
    difficulty: null,
    checkpoint_number: 0,
    active_state: null,
    recovery_state: null
  };
  const incrementCompletion = outcome === "victory";
  if (optionalBonusEarned) clearedAttempt.optional_bonus_claimed = 1;

  // Match the exact saved state loaded at the start of the turn. A competing update
  // will cause this query to return zero rows, preventing duplicate rewards.
  const ended = await closeActiveAttempt(userId, missionId, attemptId, mission.active_state, clearedAttempt, incrementCompletion, tx);

  if (ended.length === 0) {
    return { status: "update_conflict" };
  }

  // 2. Tutorial defeat ends the attempt without a result row or rewards.
  // Campaign defeat is handled separately by checkpoint recovery.
  if (outcome === "defeat") {
    const [user] = await findRewardPlayerXp(userId, tx);
    const level = calculateLevel(user.xp);

    return completion.formatResponse(nextState, attemptId, outcome, {
      completion_count: mission.completion_count,
      first_clear: false,
      credits_awarded: 0,
      xp_awarded: 0,
      level_before: level,
      level_after: level,
      ability_points_awarded: 0,
      achievements_unlocked: [],
      missions_unlocked: []
    });
  }

  // 3. Calculate the rewards and resulting player level for a successful attempt.
  const [definition] = await findMissionRows(missionId, tx);
  const { creditsAwarded, xpAwarded, higherDifficultyClear, achievementCodes } =
    await getCompletionRewards(tx, mission, definition, completion, firstClear, optionalBonusEarned);

  const completedAt = new Date().toISOString();
  const [user] = await findRewardPlayerXp(userId, tx);
  const levelBefore = calculateLevel(user.xp);
  const levelAfter = calculateLevel(user.xp + xpAwarded);

  // 4. Persist the score, combat statistics, tablet outcome and actual rewards.
  await insertMissionResult(attemptId, userId, missionId, mission.difficulty, completedAt, completion.result, creditsAwarded, xpAwarded, tx);

  const pointsAwarded = (levelAfter - levelBefore) * gameBalance.abilityPointsPerLevel;
  const missionsUnlocked = [];
  // 5. Update permanent balances. SQL increments add to the stored values directly.
  await addMissionRewards(userId, creditsAwarded, xpAwarded, pointsAwarded, tx);

  // 6. Grant new achievements and unlock the next mission on the first clear.
  const achievementsUnlocked = await grantMissionAchievements(tx, userId, achievementCodes, completedAt);

  if (firstClear) {
    const [nextMission] = await findNextMission(completion.nextMissionId, tx);
    const grantedMission = await insertNextMission(userId, nextMission.mission_id, tx);
    if (grantedMission.length > 0) {
      missionsUnlocked.push(nextMission);
    }
  }

  // 7. Format the completed attempt response from the transaction's changes.
  const progress = {
    completion_count: ended[0].completion_count,
    first_clear: firstClear,
    credits_awarded: creditsAwarded,
    xp_awarded: xpAwarded,
    level_before: levelBefore,
    level_after: levelAfter,
    ability_points_awarded: pointsAwarded,
    achievements_unlocked: achievementsUnlocked,
    missions_unlocked: missionsUnlocked
  };

  if (missionId > 0) {
    progress.difficulty = mission.difficulty;
    progress.optional_bonus_awarded = optionalBonusEarned ? definition.optional_reward_credits : 0;
    progress.optional_bonus_claimed = optionalBonusEarned ? 1 : mission.optional_bonus_claimed;
    progress.higher_difficulty_clear = higherDifficultyClear;
  }

  return completion.formatResponse(nextState, attemptId, outcome, progress, completion.result);
};

// Reward rules for first clears and replays
// Calculate rewards and eligible achievements using the mission catalogue and past results.
// Reads from the database and returns values; the completion transaction applies them later.
const getCompletionRewards = async (tx, mission, definition, completion, firstClear, optionalBonusEarned) => {
  const { user_id: userId, mission_id: missionId } = mission;

  // Start with the ordinary reward for a first clear or replay.
  let creditsAwarded = firstClear ? definition.base_reward_credits : definition.replay_reward_credits;
  let xpAwarded = firstClear ? definition.base_reward_xp : definition.replay_reward_xp;

  // Campaign missions can earn higher difficulty rewards and combat achievements.
  const difficultyOrder = ["easy", "normal", "hard"];
  let higherDifficultyClear = false;
  const achievementCodes = firstClear ? [completion.firstClearAchievementCode] : [];

  if (missionId > 0) {
    const previousResults = await listPreviousDifficulties(userId, missionId, tx);

    const currentDifficulty = difficultyOrder.indexOf(mission.difficulty);
    // Every prior difficulty must be lower than the current one to earn the higher difficulty reward.
    higherDifficultyClear = !firstClear && previousResults.length > 0 && previousResults.every(
      result => currentDifficulty > difficultyOrder.indexOf(result.difficulty)
    );

    if (higherDifficultyClear) {
      creditsAwarded = Math.floor(definition.base_reward_credits * gameBalance.rewardPercent.higherDifficultyCredits / 100);
      xpAwarded = Math.floor(definition.base_reward_xp * gameBalance.rewardPercent.higherDifficultyXp / 100);
      achievementCodes.push("rising_challenge");
    }

    // The optional bonus can be claimed on the first clear or a later replay.
    if (optionalBonusEarned) creditsAwarded += definition.optional_reward_credits;

    // Add mission-specific achievements, then check the shared combat and difficulty achievements.
    achievementCodes.push(...(completion.achievementCodes ?? []));
    const result = completion.result;
    if (result.damage_received === 0) achievementCodes.push("untouchable");
    if (result.highest_combo >= 10) achievementCodes.push("combo_specialist");
    if (result.rank === "S") achievementCodes.push("peak_performance");
    if (mission.difficulty === "hard") {
      achievementCodes.push("unstoppable");
      if (result.rank === "S") achievementCodes.push("elite_operative");
    }

    // A Set keeps each completed difficulty once, even if the player has many replays.
    const completedDifficulties = new Set(previousResults.map(result => result.difficulty));
    completedDifficulties.add(mission.difficulty);
    if (difficultyOrder.every(difficulty => completedDifficulties.has(difficulty))) {
      achievementCodes.push("triple_threat");
    }
  }

  return { creditsAwarded, xpAwarded, higherDifficultyClear, achievementCodes };
};

// Achievement writes

// Grant each achievement at most once and return newly unlocked achievements only.
const grantMissionAchievements = async (tx, userId, achievementCodes, completedAt) => {
  const unlocked = [];
  for (const code of achievementCodes) {
    const [achievement] = await findRewardAchievement(code, tx);

    const granted = await insertRewardAchievement(userId, achievement.achievement_id, completedAt, tx);

    // A previously owned achievement is ignored by the insert and produces no returned row.
    if (granted.length > 0) unlocked.push(achievement);
  }
  return unlocked;
};

// Database queries used by the service functions above.

const findRewardAchievement = (code, tx) => {
  return tx.select({
    achievement_id: achievements.achievement_id,
    name: achievements.name
  }).from(achievements).where(eq(achievements.achievement_code, code)).limit(1);
};

const insertRewardAchievement = (userId, achievementId, completedAt, tx) => {
  return tx.insert(playerAchievements).values({
    user_id: userId,
    achievement_id: achievementId,
    unlocked_at: completedAt
  }).onConflictDoNothing().returning({ achievement_id: playerAchievements.achievement_id });
};

const listPreviousDifficulties = (userId, missionId, tx) => {
  return tx.select({ difficulty: missionResults.difficulty })
    .from(missionResults).where(and(
      eq(missionResults.user_id, userId),
      eq(missionResults.mission_id, missionId)
    ));
};

const closeActiveAttempt = (userId, missionId, attemptId, previousState, clearedRun, incrementCompletion, tx) => {
  return tx.update(playerMissions)
    .set(incrementCompletion ? { ...clearedRun, completion_count: sql`${playerMissions.completion_count} + 1` } : clearedRun)
    .where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, missionId),
      eq(playerMissions.attempt_id, attemptId),
      eq(playerMissions.attempt_status, "active"),
      eq(playerMissions.active_state, previousState)
    ))
    .returning({ completion_count: playerMissions.completion_count });
};

const findRewardPlayerXp = (userId, tx) => {
  return tx.select({ xp: users.xp }).from(users)
    .where(eq(users.user_id, userId)).limit(1);
};

const insertMissionResult = (attemptId, userId, missionId, difficulty, completedAt, result, creditsAwarded, xpAwarded, tx) => {
  return tx.insert(missionResults).values({
    attempt_id: attemptId,
    user_id: userId,
    mission_id: missionId,
    difficulty: difficulty,
    completed_at: completedAt,
    ...result,
    credits_awarded: creditsAwarded,
    xp_awarded: xpAwarded
  });
};

const addMissionRewards = (userId, creditsAwarded, xpAwarded, pointsAwarded, tx) => {
  return tx.update(users).set({
    credits: sql`${users.credits} + ${creditsAwarded}`,
    xp: sql`${users.xp} + ${xpAwarded}`,
    ability_points: sql`${users.ability_points} + ${pointsAwarded}`
  }).where(eq(users.user_id, userId));
};

const findNextMission = (missionId, tx) => {
  return tx.select({
    mission_id: missions.mission_id,
    title: missions.title
  })
  .from(missions).where(eq(missions.mission_id, missionId)).limit(1);
};

const insertNextMission = (userId, missionId, tx) => {
  return tx.insert(playerMissions).values({
    user_id: userId,
    mission_id: missionId,
    completion_count: 0,
    attempt_status: "available",
    attempt_id: null,
    difficulty: null,
    checkpoint_number: 0,
    active_state: null,
    recovery_state: null,
    optional_bonus_claimed: 0
  }).onConflictDoNothing().returning({ mission_id: playerMissions.mission_id });
};
