// Shared gameplay service: validate attempts, delegate turns, and persist their results.
// Mission-specific rules and dialogue are handled by the individual turn services.
import { db } from "../db/connection.js";
import { playerMissions } from "../db/schema.js";
import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { resolveTutorialTurn, tutorialAttemptResponse, tutorialActionResponse } from "./tutorialTurnService.js";
import { resolveMissionOneTurn, mission1AttemptResponse, mission1ActionResponse } from "./missionOneTurnService.js";
import { finishMissionAttempt } from "./missionCompletionService.js";
import { createInitialState, parseMissionState, prepareMissionRecovery } from "../utils/missionStateUtils.js";
import { getMissionLoadout } from "./missionLoadoutService.js";
import { hasActiveMission, hasPausedMission, hasMissionAccess } from "../utils/missionQueryUtils.js";
import { userExists } from "../utils/userUtils.js";

// RESPONSE HELPER

// Select the appropriate response format when starting, pausing or restoring an attempt.
const missionStateResponse = (missionId, attemptId, attemptStatus, state) => {
  if (missionId === 0) {
    return tutorialAttemptResponse(state, attemptId, attemptStatus);
  }
  if (missionId === 1) {
    return mission1AttemptResponse(state, attemptId, attemptStatus);
  }
  return { mission_id: missionId, attempt_id: attemptId, attempt_status: attemptStatus, state };
};

// TURN PERSISTENCE HELPER

// Save one accepted, ongoing turn. Advance the recovery state only at a new checkpoint.
const saveMissionTurn = async (tx, mission, turn) => {
  const { user_id: userId, mission_id: missionId, attempt_id: attemptId } = mission;
  const nextState = turn.state;
  const updatedState = JSON.stringify(nextState);
  const changes = { active_state: updatedState };

  if (missionId > 0 && nextState.checkpointNumber > mission.checkpoint_number) {
    changes.checkpoint_number = nextState.checkpointNumber;
    changes.recovery_state = updatedState;
  }

  // Match the original active_state to reject another request that already updated this attempt.
  const updated = await tx.update(playerMissions)
    .set(changes)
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
  return { status: "action_applied", mission: mission1ActionResponse(nextState, attemptId, turn.events) };
};

// RECOVERY HELPERS

// Campaign defeat rewinds encounter progress to the last checkpoint within the same attempt.
const restoreCheckpointAfterDefeat = async (tx, mission, nextState) => {
  const { user_id: userId, mission_id: missionId, attempt_id: attemptId } = mission;
  const restored = parseMissionState(mission.recovery_state);

  // Keep the new request sequence number so a request from before the defeat cannot be replayed.
  restored.turnNumber = nextState.turnNumber;
  const snapshot = JSON.stringify(restored);

  const updated = await tx.update(playerMissions)
    .set({ active_state: snapshot, recovery_state: snapshot })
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

  return {
    status: "action_applied",
    mission: {
      ...missionStateResponse(missionId, attemptId, "active", restored),
      outcome: "defeat",
      feedback: "Checkpoint restored."
    }
  };
};

// Shared pause/resume flow. The state utility validates the attempt and prepares the checkpoint.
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

    // Match the earlier status and state to avoid overwriting a newer action or status change.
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

// GAMEPLAY ENTRY POINTS

// Start a new attempt after checking the player and access to the selected mission.
export const startMission = async (userId, missionId, difficulty) => {
  return db.transaction(async (tx) => {
    // 1. Check the player, mission unlock and existing attempts.
    if (!(await userExists(tx, userId))) {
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
    const attempt = missionStateResponse(missionId, attemptId, "active", initialState);

    return { status: "started", mission: missionId === 0 ? attempt : { ...attempt, difficulty } };
  });
};

// Process one action. The loaded server state determines its effects, and only accepted turns are saved.
export const missionActions = async (userId, missionId, attemptId, turnNumber, action, targetId) => {
  // 1. Select the mission's turn resolver.
  let resolver = null;
  if (missionId === 0) {
    resolver = resolveTutorialTurn;
  } else if (missionId === 1) {
    resolver = resolveMissionOneTurn;
  }
  if (!resolver) return { status: "unsupported_mission" };

  return db.transaction(async (tx) => {
    // 2. Read this player's mission and validate its attempt identity, status and turn number.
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

    // 3. Run the mission-specific rules in memory. Rejected actions return without saving.
    const turn = resolver(savedState, action, mission.difficulty, targetId);
    if (turn.status !== "action_applied") {
      return turn;
    }

    // Destructure the returned state as nextState. Outcome is null while gameplay continues.
    const { state: nextState, outcome } = turn;

    // 4. On campaign defeat, restore the last checkpoint and return the restored state.
    if (outcome === "defeat" && missionId > 0) {
      return restoreCheckpointAfterDefeat(tx, mission, nextState);
    }

    // 5. Save ongoing progress, including any new checkpoint.
    if (outcome === null) {
      return saveMissionTurn(tx, mission, turn);
    }

    // 6. Delegate terminal outcomes to the completion service using this same transaction.
    return finishMissionAttempt(tx, mission, nextState, outcome);
  });
};

// Pause and resume use the same status transition and recovery logic.
export const pauseMission = (userId, missionId, attemptId) => {
  return changeMissionStatus(userId, missionId, attemptId, "paused");
};

export const resumeMission = (userId, missionId, attemptId) => {
  return changeMissionStatus(userId, missionId, attemptId, "active");
};
