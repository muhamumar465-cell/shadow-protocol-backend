// Closes attempts and grants results, rewards, achievements, and unlocks.
// Finish Tutorial 0 or Mission 1 in the transaction started by missionActions.
// Closing the attempt, saving the result and granting rewards must commit together.
import { and, eq, sql } from "drizzle-orm";
import {
  achievements,
  missionResults,
  missions,
  playerMissions,
  users
} from "../../db/schema.js";
import { gameBalance } from "../../data/data.js";
import { calculateLevel } from "../../utils/progressionUtils.js";
import { grantAchievement } from "../achievementService.js";
import { getTutorialResult, tutorialCompletionResponse } from "./tutorialTurnService.js";
import { getMission1Result, mission1CompletionResponse } from "./missionOneTurnService.js";

// Close this exact saved attempt inside the gameplay transaction; on victory save results and grant rewards, while Tutorial defeat grants none.
export const finishMissionAttempt = async (tx, mission, nextState, outcome) => {
  const { user_id: userId, mission_id: missionId, attempt_id: attemptId } = mission;

  // 1. Choose the result rules for this mission. Keep its achievement codes
  // and next mission together so the first-clear path is easy to trace.
  let result = null;
  let firstClearAchievementCode;
  let victoryAchievementCode = null;
  let nextMissionId;

  if (missionId === 0) {
    if (outcome === "victory") result = getTutorialResult(nextState);
    firstClearAchievementCode = "first_steps";
    nextMissionId = 1;
  } else if (missionId === 1 && outcome === "victory") {
    result = getMission1Result(nextState);
    firstClearAchievementCode = "city_protector";
    victoryAchievementCode = "guardian";
    nextMissionId = 2;
  } else {
    return { status: "mission_outcome_pending", outcome, state: nextState };
  }

  const firstClear = mission.completion_count === 0;
  const optionalBonusEarned = outcome === "victory" && missionId > 0 &&
    result.optional_objective_met === 1 && mission.optional_bonus_claimed === 0;

  // 2. Close this exact attempt before paying anything. Matching the saved
  // active_state means a repeated or competing completion cannot pay twice.
  const attemptChanges = {
    attempt_status: "available",
    attempt_id: null,
    difficulty: null,
    checkpoint_number: 0,
    active_state: null,
    recovery_state: null
  };
  if (outcome === "victory") {
    attemptChanges.completion_count = sql`${playerMissions.completion_count} + 1`;
  }
  if (optionalBonusEarned) {
    attemptChanges.optional_bonus_claimed = 1;
  }

  const [closedAttempt] = await tx.update(playerMissions)
    .set(attemptChanges)
    .where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, missionId),
      eq(playerMissions.attempt_id, attemptId),
      eq(playerMissions.attempt_status, "active"),
      eq(playerMissions.active_state, mission.active_state)
    ))
    .returning({ completion_count: playerMissions.completion_count });

  if (!closedAttempt) return { status: "update_conflict" };

  // 3. Tutorial defeat closes without a result row, rewards or unlocks.
  // Campaign defeat restores a checkpoint in missionGameplayService instead.
  if (outcome === "defeat") {
    const [user] = await tx.select({ xp: users.xp }).from(users)
      .where(eq(users.user_id, userId)).limit(1);
    const level = calculateLevel(user.xp);
    const progress = {
      completion_count: mission.completion_count,
      first_clear: false,
      credits_awarded: 0,
      xp_awarded: 0,
      level_before: level,
      level_after: level,
      ability_points_awarded: 0,
      achievements_unlocked: [],
      missions_unlocked: []
    };
    return tutorialCompletionResponse(nextState, attemptId, outcome, progress);
  }

  const completion = {
    result,
    firstClear,
    optionalBonusEarned,
    firstClearAchievementCode,
    victoryAchievementCode,
    nextMissionId,
    completionCount: closedAttempt.completion_count
  };
  const rewards = await calculateVictoryRewards(tx, mission, completion);
  return finishVictory(tx, mission, nextState, completion, rewards);
};

// Calculate the reward amounts and achievement codes. No database writes happen here.
const calculateVictoryRewards = async (tx, mission, completion) => {
  const { user_id: userId, mission_id: missionId } = mission;
  const { result, firstClear, optionalBonusEarned, firstClearAchievementCode, victoryAchievementCode } = completion;

  // Tutorial has no campaign difficulty, optional bonus or combat achievements.
  const [definition] = await tx.select().from(missions)
    .where(eq(missions.mission_id, missionId)).limit(1);

  let creditsAwarded = firstClear ? definition.base_reward_credits : definition.replay_reward_credits;
  const xpAwarded = firstClear ? definition.base_reward_xp : definition.replay_reward_xp;
  let higherDifficultyClear = false;
  const achievementCodes = [];
  if (firstClear) achievementCodes.push(firstClearAchievementCode);

  if (missionId > 0) {
    const previousResults = await tx.select({ difficulty: missionResults.difficulty })
      .from(missionResults)
      .where(and(
        eq(missionResults.user_id, userId),
        eq(missionResults.mission_id, missionId)
      ));

    const difficultyOrder = ["easy", "normal", "hard"];
    const currentDifficulty = difficultyOrder.indexOf(mission.difficulty);

    // Rising Challenge is eligible when this replay beats every earlier clear's difficulty.
    if (!firstClear && previousResults.length > 0) {
      higherDifficultyClear = previousResults.every(
        previous => currentDifficulty > difficultyOrder.indexOf(previous.difficulty)
      );
    }
    if (higherDifficultyClear) {
      achievementCodes.push("rising_challenge");
    }

    // The tablet bonus can first be earned on a replay, but only once.
    if (optionalBonusEarned) creditsAwarded += definition.optional_reward_credits;

    // Guardian is for a Mission 1 victory, not for the optional tablet.
    achievementCodes.push(victoryAchievementCode);
    if (result.damage_received === 0) achievementCodes.push("untouchable");
    if (result.highest_combo >= 10) achievementCodes.push("combo_specialist");
    if (result.rank === "S") achievementCodes.push("peak_performance");
    if (mission.difficulty === "hard") {
      achievementCodes.push("unstoppable");
      if (result.rank === "S") achievementCodes.push("elite_operative");
    }

   const completedDifficulties = new Set(previousResults.map(result => result.difficulty));
   const alreadyHadAllThree = difficultyOrder.every(
      difficulty => completedDifficulties.has(difficulty)
    );

   completedDifficulties.add(mission.difficulty);
   const hasAllThreeNow = difficultyOrder.every(
      difficulty => completedDifficulties.has(difficulty)
    );

   if (!alreadyHadAllThree && hasAllThreeNow) {
      achievementCodes.push("triple_threat");
    }
  }

  return { definition, creditsAwarded, xpAwarded, higherDifficultyClear, achievementCodes };
};

// Save a victory's result, rewards and unlocks, then format the response.
const finishVictory = async (tx, mission, nextState, completion, rewards) => {
  const { user_id: userId, mission_id: missionId, attempt_id: attemptId } = mission;
  const { result, firstClear, optionalBonusEarned, nextMissionId, completionCount } = completion;
  const { definition, creditsAwarded, xpAwarded, higherDifficultyClear, achievementCodes } = rewards;

  // These writes are still inside
  // the caller's transaction, so a failure rolls back the attempt closure too.
  const completedAt = new Date().toISOString();
  const [user] = await tx.select({ xp: users.xp }).from(users)
    .where(eq(users.user_id, userId)).limit(1);
  const levelBefore = calculateLevel(user.xp);
  const levelAfter = calculateLevel(user.xp + xpAwarded);
  const pointsAwarded = (levelAfter - levelBefore) * gameBalance.abilityPointsPerLevel;

  await tx.insert(missionResults).values({
    attempt_id: attemptId,
    user_id: userId,
    mission_id: missionId,
    difficulty: mission.difficulty,
    completed_at: completedAt,
    ...result,
    credits_awarded: creditsAwarded,
    xp_awarded: xpAwarded
  });

  await tx.update(users).set({
    credits: sql`${users.credits} + ${creditsAwarded}`,
    xp: sql`${users.xp} + ${xpAwarded}`,
    ability_points: sql`${users.ability_points} + ${pointsAwarded}`
  }).where(eq(users.user_id, userId));

  const achievementsUnlocked = [];
  for (const code of achievementCodes) {
    const [achievement] = await tx.select({
      achievement_id: achievements.achievement_id,
      name: achievements.name
    }).from(achievements)
      .where(eq(achievements.achievement_code, code)).limit(1);

    const granted = await grantAchievement(tx, userId, achievement.achievement_id, completedAt);
    if (granted) achievementsUnlocked.push(achievement);
  }

  const missionsUnlocked = [];
  if (firstClear) {
    const [nextMission] = await tx.select({
      mission_id: missions.mission_id,
      title: missions.title
    }).from(missions)
      .where(eq(missions.mission_id, nextMissionId)).limit(1);

    const granted = await tx.insert(playerMissions).values({
      user_id: userId,
      mission_id: nextMission.mission_id,
      completion_count: 0,
      attempt_status: "available",
      attempt_id: null,
      difficulty: null,
      checkpoint_number: 0,
      active_state: null,
      recovery_state: null,
      optional_bonus_claimed: 0
    }).onConflictDoNothing()
      .returning({ mission_id: playerMissions.mission_id });

    if (granted.length > 0) missionsUnlocked.push(nextMission);
  }

  // Return the values actually awarded. The response formatter only
  // presents this progress; it does not calculate or write rewards.
  const progress = {
    completion_count: completionCount,
    first_clear: firstClear,
    credits_awarded: creditsAwarded,
    xp_awarded: xpAwarded,
    level_before: levelBefore,
    level_after: levelAfter,
    ability_points_awarded: pointsAwarded,
    achievements_unlocked: achievementsUnlocked,
    missions_unlocked: missionsUnlocked
  };

  if (missionId === 0) {
    return tutorialCompletionResponse(nextState, attemptId, "victory", progress);
  }

  progress.difficulty = mission.difficulty;
  progress.optional_bonus_awarded = optionalBonusEarned ? definition.optional_reward_credits : 0;
  progress.optional_bonus_claimed = optionalBonusEarned ? 1 : mission.optional_bonus_claimed;
  progress.higher_difficulty_clear = higherDifficultyClear;
  return mission1CompletionResponse(nextState, attemptId, "victory", progress, result);
};
