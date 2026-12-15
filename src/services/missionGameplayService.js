import { db } from "../db/connection.js";
import { achievements, missionResults, missions, playerAchievements, playerMissions, users } from "../db/schema.js";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { calculateLevel } from "../utils/progressionUtils.js";
import { finalHubOnboardingStep, hubOnboardingSteps } from "../data/hubOnboarding.js";
import { resolveTutorialTurn } from "./tutorialTurnService.js";
import { parseMissionState } from "../utils/missionStateUtils.js";
import { hasActiveMission } from "../utils/missionQueryUtils.js";
import { userExists } from "../utils/userUtils.js";

export const startTutorial = async (userId) => {
  const result=await db.transaction(async (tx)=>{
    if (!(await userExists(tx, userId))) {
      return { status: "not_found" };
    }

    if (await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }

    const pausedMission = await tx.select({ mission_id: playerMissions.mission_id })
          .from(playerMissions)
          .where(and(
            eq(playerMissions.user_id, userId),
            eq(playerMissions.mission_id, 0),
            eq(playerMissions.attempt_status, "paused")
          ))
          .limit(1);
    
        if (pausedMission.length > 0) {
          return { status: "paused_mission" };
        }
    
    const attemptId = randomUUID();

    const initialState = {
      stage: "briefing",
      prompt: "Welcome to Shadow Protocol. Practise attacking, dodging, and using the Tether Launcher before your first fight.",
      turnNumber: 0,
      health: 100,
      suitCode: "original_suit",
      gadgets: { tether_launcher: { charges: 5 } }
    };
    const savedState = JSON.stringify(initialState);

    const updated = await tx.update(playerMissions)
      .set({
        attempt_status: "active",
        attempt_id: attemptId,
        difficulty: null,
        checkpoint_number: 0,
        active_state: savedState,
        recovery_state: savedState
      })
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.mission_id, 0),
        eq(playerMissions.attempt_status, "available")
      ))
      .returning({ attempt_id: playerMissions.attempt_id });

    if(updated.length === 0){
      return { status: "start_conflict"}
    }

    return {
      status: "started",
      tutorial: {
        mission_id: 0,
        attempt_status: "active",
        attempt_id: attemptId,
        stage: initialState.stage,
        prompt: initialState.prompt,
        turn_number: initialState.turnNumber,
        health: initialState.health,
        suit_code: initialState.suitCode,
        gadgets: initialState.gadgets
      }
    };
  });
  return result;
};

export const tutorialActions = async (userId, attemptId, turnNumber, action) => {
  return db.transaction(async (tx) => {
    const missionRow = await tx.select().from(playerMissions)
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.mission_id, 0)
      ))
      .limit(1);

    if (missionRow.length === 0) {
      return { status: "not_found" };
    }

    const mission = missionRow[0];

    if (mission.attempt_id !== attemptId) {
      return { status: "invalid_attempt" };
    }
    if (mission.attempt_status !== "active") {
      return { status: "not_active" };
    }

    const savedState = parseMissionState(mission.active_state);

    if (!savedState) {
      return { status: "invalid_state" };
    }
    if (savedState.turnNumber !== turnNumber) {
      return { status: "invalid_turn" };
    }

    const turn = resolveTutorialTurn(savedState, action);
    if (turn.status !== "action_applied") {
      return turn;
    }

    const { state: nextState, outcome } = turn;

    if (outcome === null) {
      const updatedState = JSON.stringify(nextState);
      const updated = await tx.update(playerMissions)
        .set({ active_state: updatedState })
        .where(and(
          eq(playerMissions.user_id, userId),
          eq(playerMissions.mission_id, 0),
          eq(playerMissions.attempt_id, attemptId),
          eq(playerMissions.attempt_status, "active"),
          eq(playerMissions.active_state, mission.active_state)
        ))
        .returning({ attempt_id: playerMissions.attempt_id });

      if (updated.length === 0) {
        return { status: "update_conflict" };
      }
      return {
        status: "action_applied",
        tutorial: {
          attempt_id: attemptId,
          stage: nextState.stage,
          prompt: nextState.prompt,
          turn_number: nextState.turnNumber,
          health: nextState.health,
          gadgets: nextState.gadgets,
          enemies: nextState.enemies,
          strike_signalled: nextState.strikeSignalled
        }
      };
    }

    return finishTutorialAttempt(tx, mission, nextState, outcome);
  });
};

const finishTutorialAttempt = async (tx, mission, nextState, outcome) => {
  const { user_id: userId, attempt_id: attemptId } = mission;
  const clearedRun = {
    attempt_status: "available",
    attempt_id: null,
    difficulty: null,
    checkpoint_number: 0,
    active_state: null,
    recovery_state: null
  };
  if (outcome === "victory") {
    clearedRun.completion_count = sql`${playerMissions.completion_count} + 1`;
  }

  const ended = await tx.update(playerMissions)
    .set(clearedRun)
    .where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, 0),
      eq(playerMissions.attempt_id, attemptId),
      eq(playerMissions.attempt_status, "active"),
      eq(playerMissions.active_state, mission.active_state)
    ))
    .returning({ completion_count: playerMissions.completion_count });

  if (ended.length === 0) {
    return { status: "update_conflict" };
  }

  if (outcome === "defeat") {
    const userRows = await tx.select({ xp: users.xp }).from(users)
      .where(eq(users.user_id, userId)).limit(1);
    const level = calculateLevel(userRows[0].xp);

    return {
      status: "action_applied",
      tutorial: {
        attempt_id: attemptId,
        stage: "result",
        outcome: "defeat",
        prompt: "You were defeated. Start Tutorial 0 again to retry.",
        turn_number: nextState.turnNumber,
        health: 0,
        completion_count: mission.completion_count,
        first_clear: false,
        credits_awarded: 0,
        xp_awarded: 0,
        level_before: level,
        level_after: level,
        ability_points_awarded: 0,
        achievements_unlocked: [],
        missions_unlocked: []
      }
    };
  }

  const tutorialRows = await tx.select().from(missions)
    .where(eq(missions.mission_id, 0)).limit(1);

  const firstClear = mission.completion_count === 0;
  const tutorial = tutorialRows[0];
  const creditsAwarded=firstClear? tutorial.base_reward_credits : tutorial.replay_reward_credits
  const xpAwarded=firstClear? tutorial.base_reward_xp : tutorial.replay_reward_xp
  const completedAt = new Date().toISOString();
  const userRows = await tx.select({ xp: users.xp }).from(users)
    .where(eq(users.user_id, userId)).limit(1);

  const levelBefore = calculateLevel(userRows[0].xp);
  const levelAfter = calculateLevel(userRows[0].xp + xpAwarded);

  await tx.insert(missionResults).values({
    attempt_id: attemptId,
    user_id: userId,
    mission_id: 0,
    difficulty: null,
    completed_at: completedAt,
    turns_taken: nextState.fightTurns,
    damage_received: 100 - nextState.health,
    highest_combo: 0,
    optional_objective_met: 0,
    score: null,
    rank: null,
    credits_awarded: creditsAwarded,
    xp_awarded: xpAwarded
  });

  let pointsAwarded = 0;
  const achievementsUnlocked = [];
  const missionsUnlocked = [];
  if (firstClear) {
    pointsAwarded = levelAfter - levelBefore;

    await tx.update(users).set({
      credits: sql`${users.credits} + ${creditsAwarded}`,
      xp: sql`${users.xp} + ${xpAwarded}`,
      ability_points: sql`${users.ability_points} + ${pointsAwarded}`
    }).where(eq(users.user_id, userId));

    const firstSteps = await tx.select({
      achievement_id: achievements.achievement_id,
      name: achievements.name
    })
    .from(achievements)
    .where(eq(achievements.achievement_code, "first_steps")).limit(1);

    const grantedAchievement = await tx.insert(playerAchievements).values({
      user_id: userId,
      achievement_id: firstSteps[0].achievement_id,
      unlocked_at: completedAt
    }).onConflictDoNothing()
    .returning({ achievement_id: playerAchievements.achievement_id });

    if (grantedAchievement.length > 0) {
      achievementsUnlocked.push(firstSteps[0]);
    }

    const missionOne = await tx.select({
      mission_id: missions.mission_id,
      title: missions.title
    })
      .from(missions).where(eq(missions.mission_id, 1)).limit(1);

    const grantedMission = await tx.insert(playerMissions).values({
      user_id: userId,
      mission_id: missionOne[0].mission_id,
      completion_count: 0,
      attempt_status: "available",
      attempt_id: null,
      difficulty: null,
      checkpoint_number: 0,
      active_state: null,
      recovery_state: null,
      optional_bonus_claimed: 0
    }).onConflictDoNothing().returning({ mission_id: playerMissions.mission_id });
    if (grantedMission.length > 0) {
      missionsUnlocked.push(missionOne[0]);
    }
  }

  return {
    status: "action_applied",
    tutorial: {
      attempt_id: attemptId,
      stage: "result",
      outcome: "victory",
      prompt: firstClear
        ? "Tutorial complete! You earned your first-clear rewards. Explore the hub before Mission 1."
        : "Tutorial replay complete. Replays award no credits or XP.",
      turn_number: nextState.turnNumber,
      health: nextState.health,
      completion_count: ended[0].completion_count,
      first_clear: firstClear,
      credits_awarded: creditsAwarded,
      xp_awarded: xpAwarded,
      level_before: levelBefore,
      level_after: levelAfter,
      ability_points_awarded: pointsAwarded,
      achievements_unlocked: achievementsUnlocked,
      missions_unlocked: missionsUnlocked
    }
  };
};

export const pauseTutorial = async (userId, attemptId) => {
  return db.transaction(async (tx) => {
    const rows = await tx.select().from(playerMissions)
      .where(and(eq(playerMissions.user_id, userId), eq(playerMissions.mission_id, 0)))
      .limit(1);

    if (rows.length === 0) {
      return { status: "not_found" };
    }

    const mission = rows[0];
    if (mission.attempt_id !== attemptId) {
      return { status: "invalid_attempt" };
    }
    if (mission.attempt_status !== "active") {
      return { status: "not_active" };
    }

    const updated = await tx.update(playerMissions)
      .set({
        attempt_status: "paused",
        active_state: mission.recovery_state
      })
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.mission_id, 0),
        eq(playerMissions.attempt_id, attemptId),
        eq(playerMissions.attempt_status, "active"),
        eq(playerMissions.active_state, mission.active_state)
      ))
      .returning({ attempt_id: playerMissions.attempt_id });

    if (updated.length === 0) {
      return { status: "pause_conflict" };
    }

    const state = parseMissionState(mission.recovery_state);
    return {
      status: "paused",
      tutorial: {
        mission_id: 0,
        attempt_status: "paused",
        attempt_id: attemptId,
        stage: state.stage,
        prompt: state.prompt,
        turn_number: state.turnNumber,
        health: state.health,
        suit_code: state.suitCode,
        gadgets: state.gadgets
      }
    };
  });
};

export const resumeTutorial = async (userId, attemptId) => {
  return db.transaction(async (tx) => {
    const rows = await tx.select().from(playerMissions)
      .where(and(eq(playerMissions.user_id, userId), eq(playerMissions.mission_id, 0)))
      .limit(1);

    if (rows.length === 0) {
      return { status: "not_found" };
    }

    const mission = rows[0];
    if (mission.attempt_id !== attemptId) {
      return { status: "invalid_attempt" };
    }
    if (mission.attempt_status !== "paused") {
      return { status: "not_paused" };
    }

    if (await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }

    const updated = await tx.update(playerMissions)
      .set({
        attempt_status: "active",
        active_state: mission.recovery_state
      })
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.mission_id, 0),
        eq(playerMissions.attempt_id, attemptId),
        eq(playerMissions.attempt_status, "paused"),
        eq(playerMissions.active_state, mission.active_state)
      ))
      .returning({ attempt_id: playerMissions.attempt_id });

    if (updated.length === 0) {
      return { status: "resume_conflict" };
    }

    const state = parseMissionState(mission.recovery_state);
    return {
      status: "resumed",
      tutorial: {
        mission_id: 0,
        attempt_status: "active",
        attempt_id: attemptId,
        stage: state.stage,
        prompt: state.prompt,
        turn_number: state.turnNumber,
        health: state.health,
        suit_code: state.suitCode,
        gadgets: state.gadgets
      }
    };
  });
};

export const getHubOnboarding = async (userId, requestedStep) => {
  const userRows = await db.select({
    hub_onboarding_step: users.hub_onboarding_step
  }).from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  if (userRows.length === 0) {
    return { status: "user_not_found" };
  }

  const tutorialResult = await db.select({ attempt_id: missionResults.attempt_id })
    .from(missionResults)
    .where(and(
      eq(missionResults.user_id, userId),
      eq(missionResults.mission_id, 0)
    ))
    .limit(1);

  if (tutorialResult.length === 0) {
    return { status: "found", onboarding: { status: "locked", step: null, saved_step: null } };
  }

  const savedStep = userRows[0].hub_onboarding_step;

  if (!Number.isInteger(savedStep) || savedStep < 0 || savedStep > finalHubOnboardingStep) {
    return { status: "invalid_state" };
  }

  let step = savedStep;
  if (requestedStep !== undefined) {
    if (!Number.isInteger(requestedStep) || requestedStep < 0 || requestedStep > finalHubOnboardingStep) {
      return { status: "invalid_step" };
    }
    if (requestedStep > savedStep) {
      return { status: "step_not_reached" };
    }
    step = requestedStep;
  }

  return {
    status: "found",
    onboarding: {
      step,
      saved_step: savedStep,
      ...hubOnboardingSteps[step]
    }
  };
};

export const advanceHubOnboarding = async (userId, expectedStep) => {
  return db.transaction(async (tx) => {
    const userRows = await tx.select({
      hub_onboarding_step: users.hub_onboarding_step
    }).from(users)
      .where(eq(users.user_id, userId))
      .limit(1);

    if (userRows.length === 0) {
      return { status: "user_not_found" };
    }

    const tutorialResult = await tx.select({ attempt_id: missionResults.attempt_id })
      .from(missionResults)
      .where(and(
        eq(missionResults.user_id, userId),
        eq(missionResults.mission_id, 0)
      ))
      .limit(1);

    if (tutorialResult.length === 0) {
      return { status: "onboarding_locked" };
    }

    const step = userRows[0].hub_onboarding_step;
    if (step !== expectedStep) {
      return { status: "step_conflict" };
    }
    if (step === finalHubOnboardingStep) {
      return { status: "already_completed" };
    }

    const nextStep = step + 1;
    const updated = await tx.update(users)
      .set({ hub_onboarding_step: nextStep })
      .where(and(
        eq(users.user_id, userId),
        eq(users.hub_onboarding_step, expectedStep)
      ))
      .returning({ hub_onboarding_step: users.hub_onboarding_step });

    if (updated.length === 0) {
      return { status: "step_conflict" };
    }

    return {
      status: nextStep === finalHubOnboardingStep ? "completed" : "advanced",
      onboarding: {
        step: nextStep,
        saved_step: nextStep,
        ...hubOnboardingSteps[nextStep]
      }
    };
  });
};
