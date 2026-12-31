// Coordinates mission attempts, turns, checkpoints, pause, and resume.
// Shared gameplay service: validate attempts, delegate turns, and persist their results.
// Mission-specific rules and dialogue are handled by the individual turn services.
import { and, eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { playerMissions } from "../../db/schema.js";
import { hasActiveMission, hasMissionAccess } from "../missionService.js";
import { userExistsInTransaction } from "../userService.js";
import { randomUUID } from "node:crypto";
import { resolveTutorialTurn, tutorialAttemptResponse, tutorialActionResponse, tutorialRecoveryResponse } from "./tutorialTurnService.js";
import { resolveMissionOneTurn, mission1AttemptResponse, mission1ActionResponse, mission1RecoveryResponse } from "./missionOneTurnService.js";
import { finishMissionAttempt } from "./missionCompletionService.js";
import { createInitialState, parseMissionState, prepareMissionRecovery } from "../../utils/missionUtils.js";
import { getMissionLoadout } from "./missionLoadoutService.js";

// The shared attempt flow stays below. These are the existing mission-specific
// turn rules and response formats it needs; adding a mission changes this list.
const missionHandlers = {
  0: {
    resolveTurn: resolveTutorialTurn,
    attemptResponse: tutorialAttemptResponse,
    actionResponse: tutorialActionResponse,
    recoveryResponse: tutorialRecoveryResponse
  },
  1: {
    resolveTurn: resolveMissionOneTurn,
    attemptResponse: mission1AttemptResponse,
    actionResponse: mission1ActionResponse,
    recoveryResponse: mission1RecoveryResponse
  }
};

// Route handlers call the four functions below.

// Start a new attempt after checking the player and access to the selected mission.
export const startMission = async (userId, missionId, difficulty) => {
  return db.transaction(async (tx) => {
    // 1. Check the player, mission unlock and existing attempts.
    if (!(await userExistsInTransaction(tx, userId))) {
      return { status: "user_not_found" };
    }
    if (!(await hasMissionAccess(tx, userId, missionId))) {
      return { status: "mission_locked" };
    }
    if (await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }
    if (await hasPausedMission(tx, userId, missionId)) {
      return { status: "paused_mission for this mission." };
    }

    // 2. Snapshot equipment and stats for the entire attempt. Tutorial uses its fixed loadout.
    const loadout = missionId === 0 ? undefined : await getMissionLoadout(tx, userId);
    if (missionId > 0 && !loadout) return { status: "invalid_state" };
    const initialState = createInitialState(missionId, loadout);
    if (!initialState) return { status: "unsupported_mission" };
    // 3. Generate a new attempt ID and initialise both snapshots at the starting point.
    const attemptId = randomUUID();
    const savedState = JSON.stringify(initialState);
    const updated = await startAvailableAttempt(userId, missionId, attemptId, difficulty, savedState, tx);

    if (updated.length === 0) return { status: "start_conflict" };
    const attempt = missionStateResponse(missionId, attemptId, "active", initialState);

    return { status: "started", mission: missionId === 0 ? attempt : { ...attempt, difficulty } };
  });
};

// Process one action. The loaded server state determines its effects, and only accepted turns are saved.
export const missionActions = async (userId, missionId, attemptId, turnNumber, action, targetId) => {
  const handler = missionHandlers[missionId];
  if (!handler) return { status: "unsupported_mission" };

  return db.transaction(async (tx) => {
    // 2. Read this player's mission and validate its attempt identity, status and turn number.
    const [mission] = await findPlayerMission(userId, missionId, tx);
    if (!mission) {
      return { status: "not_found" };
    }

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
      const response = handler.recoveryResponse(savedState, attemptId);
      if (missionId === 0) return { status: "invalid_turn", tutorial: response };
      return { status: "invalid_turn", mission: response };
    }

    // 3. Run the mission-specific rules in memory. Rejected actions return without saving.
    const turn = handler.resolveTurn(savedState, action, mission.difficulty, targetId);
    if (turn.status !== "action_applied") {
      const needsRecovery = turn.status === "invalid_action" ||
        (missionId === 1 && turn.status === "not_implemented");
      if (needsRecovery) {
        // The resolver may have changed its in-memory copy before rejecting.
        const unchangedState = parseMissionState(mission.active_state);
        const response = handler.recoveryResponse(unchangedState, attemptId);
        if (missionId === 0) turn.tutorial = response;
        else turn.mission = response;
      }
      return turn;
    }

    // The resolver returns a proposed state. This service decides what to persist.
    const { state: nextState, outcome } = turn;

    // 4. On campaign defeat, restore the last checkpoint and return the restored state.
    if (outcome === "defeat" && missionId > 0) {
      return restoreCheckpointAfterDefeat(tx, mission, nextState);
    }

    // 5. Save ongoing progress, including any new checkpoint.
    if (outcome === null) {
      return saveMissionTurn(tx, mission, turn, handler);
    }

    // 6. Victory or tutorial defeat closes the attempt in this same transaction.
    return finishMissionAttempt(tx, mission, nextState, outcome);
  });
};

// Pause and resume use the same status transition and recovery logic.
// Change an active attempt to paused while preserving its saved current state.
export const pauseMission = (userId, missionId, attemptId) => {
  return changeMissionStatus(userId, missionId, attemptId, "paused");
};

// Move a paused attempt back to active without rebuilding its saved player or checkpoint state.
export const resumeMission = (userId, missionId, attemptId) => {
  return changeMissionStatus(userId, missionId, attemptId, "active");
};

// Save an accepted turn

// Save one accepted, ongoing turn. Advance the recovery state only at a new checkpoint.
const saveMissionTurn = async (tx, mission, turn, handler) => {
  const { user_id: userId, mission_id: missionId, attempt_id: attemptId } = mission;
  const nextState = turn.state;
  const updatedState = JSON.stringify(nextState);
  const changes = { active_state: updatedState };

  if (missionId > 0 && nextState.checkpointNumber > mission.checkpoint_number) {
    changes.checkpoint_number = nextState.checkpointNumber;
    changes.recovery_state = updatedState;
  }

  // Match the original active_state to reject another request that already updated this attempt.
  const updated = await updateAttemptState(userId, missionId, attemptId, "active", mission.active_state, changes, tx);

  if (updated.length === 0) {
    return { status: "update_conflict" };
  }

  const response = handler.actionResponse(nextState, attemptId, turn.events, turn.wasCombatAction);
  if (missionId === 0) return { status: "action_applied", tutorial: response };
  return { status: "action_applied", mission: response };
};

// Checkpoint recovery and pause/resume

// Campaign defeat rewinds encounter progress to the last checkpoint within the same attempt.
const restoreCheckpointAfterDefeat = async (tx, mission, nextState) => {
  const { user_id: userId, mission_id: missionId, attempt_id: attemptId } = mission;
  const restored = parseMissionState(mission.recovery_state);

  // Keep the new request sequence number so a request from before the defeat cannot be replayed.
  restored.turnNumber = nextState.turnNumber;
  const snapshot = JSON.stringify(restored);
  const changes = { active_state: snapshot, recovery_state: snapshot };

  const updated = await updateAttemptState(userId, missionId, attemptId, "active", mission.active_state, changes, tx);

  if (updated.length === 0) {
    return { status: "update_conflict" };
  }

  const response = missionHandlers[missionId].actionResponse(restored, attemptId, [], true);

  return {
    status: "action_applied",
    mission: {
      ...response,
      outcome: "defeat",
      feedback: "Checkpoint restored."
    }
  };
};

// Shared pause/resume flow. This changes status and keeps the current saved turn.
const changeMissionStatus = async (userId, missionId, attemptId, nextStatus) => {
  return db.transaction(async (tx) => {
    const [mission] = await findPlayerMission(userId, missionId, tx);
    const recovery = prepareMissionRecovery(mission, attemptId, nextStatus);
    if (recovery.status !== "ready") return recovery;

    if (nextStatus === "active" && await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }

    // Match the earlier status and state to avoid overwriting a newer action or status change.
    const updated = await updateAttemptState(userId, missionId, attemptId, recovery.expectedStatus, mission.active_state, recovery.changes, tx);
    if (updated.length === 0) {
      return { status: nextStatus === "paused" ? "pause_conflict" : "resume_conflict" };
    }

    return {
      status: nextStatus === "paused" ? "paused" : "resumed",
      mission: missionStateResponse(missionId, attemptId, nextStatus, recovery.state)
    };
  });
};

// Format the attempt response

// Select the appropriate response format when starting, pausing or restoring an attempt.
const missionStateResponse = (missionId, attemptId, attemptStatus, state) => {
  const handler = missionHandlers[missionId];
  if (handler) return handler.attemptResponse(state, attemptId, attemptStatus);
  return { mission_id: missionId, attempt_id: attemptId, attempt_status: attemptStatus, state };
};

// Attempt queries

// Read this player's mission progress row, including the saved attempt and snapshots.
const findPlayerMission = (userId, missionId, tx) => {
  return tx.select().from(playerMissions).where(and(
    eq(playerMissions.user_id, userId),
    eq(playerMissions.mission_id, missionId)
  )).limit(1);
};

// Return whether this player must resume an existing paused attempt for this mission.
const hasPausedMission = async (tx, userId, missionId) => {
  const rows = await tx.select({ attempt_status: playerMissions.attempt_status })
    .from(playerMissions)
    .where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, missionId),
      eq(playerMissions.attempt_status, "paused")
    ))
    .limit(1);
  return rows.length > 0;
};

// Turn an available mission row into an active attempt, starting both saved snapshots at the same state.
const startAvailableAttempt = (userId, missionId, attemptId, difficulty, savedState, tx) => {
  return tx.update(playerMissions).set({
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
};

// Update only the matching attempt, status and prior state; an empty result signals a competing request.
const updateAttemptState = (userId, missionId, attemptId, expectedStatus, previousState, changes, tx) => {
  return tx.update(playerMissions)
    .set(changes)
    .where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, missionId),
      eq(playerMissions.attempt_id, attemptId),
      eq(playerMissions.attempt_status, expectedStatus),
      eq(playerMissions.active_state, previousState)
    ))
    .returning({ attempt_id: playerMissions.attempt_id });
};
