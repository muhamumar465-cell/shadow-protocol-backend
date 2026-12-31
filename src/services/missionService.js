// Reads mission access, progress, and catalogue information.
import { userExists } from "./userService.js";
import { asc, eq, and, desc } from "drizzle-orm";
import { db } from "../db/index.js";
import { missions, playerMissions, missionResults } from "../db/schema.js";
import { parseMissionState, toMissionDetailState } from "../utils/missionUtils.js";

// Return the mission catalogue in mission ID order.
export const getMissions = async () => {
  return db.select().from(missions).orderBy(asc(missions.mission_id));
};

// Return one catalogue mission, or null when it does not exist.
export const getMissionById = async (missionId) => {
  const result = await db.select().from(missions)
    .where(eq(missions.mission_id, missionId)).limit(1);

  return result[0] || null;
};

// Merge catalogue missions with this player's access and progress; missing progress means locked.
export const getPlayerMissions = async (userId) => {
  if (!(await userExists(userId))) {
    return null;
  }

  const catalogue = await getMissions();
  const progressRows = await listMissionProgress(userId);

  return catalogue.map((mission) => {
    const progressRow = progressRows.find(
      (row) => row.mission_id === mission.mission_id
    );
    const progress = progressRow || {
      attempt_status: null,
      completion_count: 0,
      checkpoint_number: null,
      optional_bonus_claimed: 0,
      difficulty: null
    };

    let status = "locked";

    if (progressRow) {
      status = progress.attempt_status;

      if (status === "available" && progress.completion_count > 0) {
        status = "completed";
      }
    }

    return {
      ...mission,
      status,
      attempt_status: progress.attempt_status,
      completion_count: progress.completion_count,
      completed: progress.completion_count > 0,
      checkpoint_number: progress.checkpoint_number,
      optional_bonus_claimed: progress.optional_bonus_claimed,
      difficulty: progress.difficulty
    };
  });
};

// Return one mission's progress, past results, and saved current attempt when active or paused.
export const getPlayerMissionById = async (userId, missionId) => {
  const progression = await getPlayerMissions(userId);

  if (progression === null) {
    return { status: "user_not_found" };
  }

  const row = progression.find((mission) => mission.mission_id === missionId);

  if (!row) {
    return { status: "mission_not_found" };
  }

  const {
    status, attempt_status, completion_count, completed, checkpoint_number,
    optional_bonus_claimed, difficulty, ...mission
  } = row;

  const results = await listPastMissionResults(userId, missionId);
  const pastResults = results.map(({ user_id, mission_id, ...result }) => result);

  let currentAttempt = null;
  if (attempt_status === "active" || attempt_status === "paused") {
    const attemptRows = await findAttemptSummary(userId, missionId);
    const attempt = attemptRows[0];

    if (attempt) {
      const savedState = parseMissionState(attempt.active_state);
      const state = toMissionDetailState(savedState);

      currentAttempt = { attempt_id: attempt.attempt_id, difficulty: attempt.difficulty, state };
    }
  }

  return {
    status: "found",
    mission: {
      mission,
      progress: { status, attempt_status, completion_count, completed, checkpoint_number, optional_bonus_claimed, difficulty },
      pastResults,
      currentAttempt
    }
  };
};

// Queries used by the workflows above.

// Read this player's access and progress rows for all missions.
const listMissionProgress = (userId) => {
  return db.select({
    mission_id: playerMissions.mission_id,
    attempt_status: playerMissions.attempt_status,
    completion_count: playerMissions.completion_count,
    checkpoint_number: playerMissions.checkpoint_number,
    optional_bonus_claimed: playerMissions.optional_bonus_claimed,
    difficulty: playerMissions.difficulty
  }).from(playerMissions).where(eq(playerMissions.user_id, userId));
};

// Read this player's completed attempts for one mission, newest first.
const listPastMissionResults = (userId, missionId) => {
  return db.select().from(missionResults)
    .where(and(eq(missionResults.user_id, userId), eq(missionResults.mission_id, missionId)))
    .orderBy(desc(missionResults.completed_at), desc(missionResults.attempt_id));
};

// Read the saved current attempt needed by the mission detail response.
const findAttemptSummary = (userId, missionId) => {
  return db.select({
    attempt_id: playerMissions.attempt_id,
    difficulty: playerMissions.difficulty,
    active_state: playerMissions.active_state
  }).from(playerMissions)
    .where(and(eq(playerMissions.user_id, userId), eq(playerMissions.mission_id, missionId)))
    .limit(1);
};

// Return whether this player already has any active mission inside the caller's transaction.
export const hasActiveMission = async (tx, userId) => {
  const rows = await tx.select({ mission_id: playerMissions.mission_id })
    .from(playerMissions)
    .where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.attempt_status, "active")
    ))
    .limit(1);

  return rows.length > 0;
};

// Return whether this player has an access row for the requested mission.
export const hasMissionAccess = async (tx, userId, missionId) => {
  const rows = await tx.select({ mission_id: playerMissions.mission_id })
    .from(playerMissions)
    .where(and(
      eq(playerMissions.user_id, userId),
      eq(playerMissions.mission_id, missionId)
    ))
    .limit(1);

  return rows.length > 0;
};
