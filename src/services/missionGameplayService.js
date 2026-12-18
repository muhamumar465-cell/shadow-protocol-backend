import { db } from "../db/connection.js";
import { achievements, missionResults, missions, playerAchievements, playerMissions, users } from "../db/schema.js";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { calculateLevel } from "../utils/progressionUtils.js";
import { finalHubOnboardingStep, hubOnboardingSteps } from "../data/hubOnboarding.js";
import { resolveTutorialTurn, tutorialAttemptResponse, tutorialActionResponse, getTutorialResult, tutorialCompletionResponse, tutorialFirstClear } from "./tutorialTurnService.js";
import { resolveMissionOneTurn } from "./missionOneTurnService.js";
import { createInitialState, parseMissionState, prepareMissionRecovery } from "../utils/missionStateUtils.js";
import { getMissionLoadout } from "./missionLoadoutService.js";
import { hasActiveMission, hasPausedMission, hasMissionAccess } from "../utils/missionQueryUtils.js";
import { userExists } from "../utils/userUtils.js";

const missionStateResponse = (missionId, attemptId, attemptStatus, state) => {
  if (missionId === 0) {
    return tutorialAttemptResponse(state, attemptId, attemptStatus);
  }
  return { mission_id: missionId, attempt_status: attemptStatus, attempt_id: attemptId, state };
};

const finishMissionAttempt = async (tx, mission, nextState, outcome, completion) => {
  const { user_id: userId, attempt_id: attemptId, mission_id: missionId } = mission;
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
      eq(playerMissions.mission_id, missionId),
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

  const missionRows = await tx.select().from(missions)
    .where(eq(missions.mission_id, missionId)).limit(1);

  const firstClear = mission.completion_count === 0;
  const definition = missionRows[0];
  const creditsAwarded = firstClear ? definition.base_reward_credits : definition.replay_reward_credits;
  const xpAwarded = firstClear ? definition.base_reward_xp : definition.replay_reward_xp;
  const completedAt = new Date().toISOString();
  const userRows = await tx.select({ xp: users.xp }).from(users)
    .where(eq(users.user_id, userId)).limit(1);

  const levelBefore = calculateLevel(userRows[0].xp);
  const levelAfter = calculateLevel(userRows[0].xp + xpAwarded);

  await tx.insert(missionResults).values({
    attempt_id: attemptId,
    user_id: userId,
    mission_id: missionId,
    difficulty: mission.difficulty,
    completed_at: completedAt,
    ...completion.result,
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

    const firstClearAchievement = await tx.select({
      achievement_id: achievements.achievement_id,
      name: achievements.name
    })
    .from(achievements)
    .where(eq(achievements.achievement_code, completion.firstClear.achievementCode)).limit(1);

    const grantedAchievement = await tx.insert(playerAchievements).values({
      user_id: userId,
      achievement_id: firstClearAchievement[0].achievement_id,
      unlocked_at: completedAt
    }).onConflictDoNothing()
    .returning({ achievement_id: playerAchievements.achievement_id });

    if (grantedAchievement.length > 0) {
      achievementsUnlocked.push(firstClearAchievement[0]);
    }

    const nextMission = await tx.select({
      mission_id: missions.mission_id,
      title: missions.title
    })
    .from(missions).where(eq(missions.mission_id, completion.firstClear.nextMissionId)).limit(1);

    const grantedMission = await tx.insert(playerMissions).values({
      user_id: userId,
      mission_id: nextMission[0].mission_id,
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
      missionsUnlocked.push(nextMission[0]);
    }
  }

  return completion.formatResponse(nextState, attemptId, outcome, {
    completion_count: ended[0].completion_count,
    first_clear: firstClear,
    credits_awarded: creditsAwarded,
    xp_awarded: xpAwarded,
    level_before: levelBefore,
    level_after: levelAfter,
    ability_points_awarded: pointsAwarded,
    achievements_unlocked: achievementsUnlocked,
    missions_unlocked: missionsUnlocked
  });
};

const changeMissionStatus = async (userId, missionId, attemptId, nextStatus) => {
  return db.transaction(async (tx) => {
    const rows = await tx.select().from(playerMissions).where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, missionId)
    )).limit(1);
    const mission = rows[0];
    const recovery = prepareMissionRecovery(mission, attemptId, nextStatus);
    if (recovery.status !== "ready") return recovery;

    if (nextStatus === "active" && await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }

    const updated = await tx.update(playerMissions).set(recovery.changes).where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, missionId),
      eq(playerMissions.attempt_id, attemptId),
      eq(playerMissions.attempt_status, recovery.expectedStatus),
      eq(playerMissions.active_state, mission.active_state)
    )).returning({ attempt_id: playerMissions.attempt_id });
    if (updated.length === 0) {
      return { status: nextStatus === "paused" ? "pause_conflict" : "resume_conflict" };
    }

    return {
      status: nextStatus === "paused" ? "paused" : "resumed",
      mission: missionStateResponse(missionId, attemptId, nextStatus, recovery.state)
    };
  });
};

export const startMission = async (userId, missionId, difficulty) => {
  return db.transaction(async (tx) => {
    if (!(await userExists(tx, userId))){
      return { status: "user_not_found" };
    }
    if (!(await hasMissionAccess(tx,userId, missionId))){
      return { status: "mission_locked" };
    }
    if(await hasActiveMission(tx,userId)){
      return { status: "active_mission"}
    }
    if(await hasPausedMission(tx, userId, missionId)){
      return { status: "paused_mission for this mission."}
    }

    if (missionId !== 0 && missionId !== 1) return { status: "unsupported_mission" };
    const loadout = missionId === 0 ? undefined : await getMissionLoadout(tx, userId);
    if (missionId !== 0 && !loadout) return { status: "invalid_loadout" };
    const initialState = createInitialState(missionId, loadout);
    if (!initialState) return { status: "unsupported_mission" };
    const attemptId = randomUUID();
    const savedState = JSON.stringify(initialState);
    const updated = await tx.update(playerMissions).set({
      attempt_status: "active",
      attempt_id: attemptId,
      difficulty,
      checkpoint_number: 0,
      active_state: savedState,
      recovery_state: savedState
    }).where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, missionId),
      eq(playerMissions.attempt_status, "available")
    )).returning({ attempt_id: playerMissions.attempt_id });

    if (updated.length === 0) return { status: "start_conflict" };
    const attempt = missionId === 0
      ? missionStateResponse(missionId, attemptId, "active", initialState)
      : { mission_id: missionId, attempt_status: "active", attempt_id: attemptId, difficulty, state: initialState };

    return { status: "started", mission: attempt, tutorial: missionId === 0 ? attempt : undefined };
  });
};

export const missionActions = async (userId, missionId, attemptId, turnNumber, action) => {
  const resolver = missionId === 0 ? resolveTutorialTurn
    : missionId === 1 ? resolveMissionOneTurn : null;
  if (!resolver) return { status: "unsupported_mission" };

  return db.transaction(async (tx) => {
    const missionRow = await tx.select().from(playerMissions)
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.mission_id, missionId)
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

    const turn = resolver(savedState, action);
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
          eq(playerMissions.mission_id, missionId),
          eq(playerMissions.attempt_id, attemptId),
          eq(playerMissions.attempt_status, "active"),
          eq(playerMissions.active_state, mission.active_state)
        ))
        .returning({ attempt_id: playerMissions.attempt_id });

      if (updated.length === 0) {
        return { status: "update_conflict" };
      }
      if (missionId === 0) {
        return { status: "action_applied", tutorial: tutorialActionResponse(nextState, attemptId) };
      }
      return { status: "action_applied", mission: { mission_id: missionId, attempt_id: attemptId, state: nextState } };
    }

    if (missionId === 0) {
      return finishMissionAttempt(tx, mission, nextState, outcome, {
        result: outcome === "victory" ? getTutorialResult(nextState) : null,
        firstClear: tutorialFirstClear,
        formatResponse: tutorialCompletionResponse
      });
    }
    return { status: "mission_outcome_pending", outcome, state: nextState };
  });
};

export const pauseMission = (userId, missionId, attemptId) => {
  return changeMissionStatus(userId, missionId, attemptId, "paused");
};

export const resumeMission = (userId, missionId, attemptId) => {
  return changeMissionStatus(userId, missionId, attemptId, "active");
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
