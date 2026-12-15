import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../db/connection.js";
import { userExists } from "../utils/userUtils.js";
import { missions, missionResults, playerMissions } from "../db/schema.js";
import { parseMissionState, toMissionDetailState } from "../utils/missionStateUtils.js";

export const getMissions = async () => {
  return db.select().from(missions).orderBy(asc(missions.mission_id));
};

export const getMissionById = async (missionId) => {
  const result = await db.select().from(missions)
    .where(eq(missions.mission_id, missionId)).limit(1);

  return result[0] || null;
};

export const getPlayerMissions = async (userId) => {
  if (!(await userExists(db, userId))) {
    return null;
  }

  const catalogue = await getMissions();
  const progressRows = await db.select({
    mission_id: playerMissions.mission_id,
    attempt_status: playerMissions.attempt_status,
    completion_count: playerMissions.completion_count,
    checkpoint_number: playerMissions.checkpoint_number,
    optional_bonus_claimed: playerMissions.optional_bonus_claimed,
    difficulty: playerMissions.difficulty
  }).from(playerMissions).where(eq(playerMissions.user_id, userId));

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

  const results = await db.select().from(missionResults)
    .where(and(eq(missionResults.user_id, userId), eq(missionResults.mission_id, missionId)))
    .orderBy(desc(missionResults.completed_at), desc(missionResults.attempt_id));
  const pastResults = results.map(({ user_id, mission_id, ...result }) => result);

  let currentAttempt = null;
  if (attempt_status === "active" || attempt_status === "paused") {
    const attemptRows = await db.select({
      attempt_id: playerMissions.attempt_id,
      difficulty: playerMissions.difficulty,
      active_state: playerMissions.active_state
    }).from(playerMissions)
      .where(and(eq(playerMissions.user_id, userId), eq(playerMissions.mission_id, missionId)))
      .limit(1);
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
