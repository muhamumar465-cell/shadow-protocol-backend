import { asc, eq } from "drizzle-orm";
import { db } from "../db/connection.js";
import { missions, playerMissions, users } from "../db/schema.js";

export const getMissions = async () => {
  return db.select().from(missions).orderBy(asc(missions.mission_id));
};

export const getMissionById = async (missionId) => {
  const result = await db.select().from(missions)
    .where(eq(missions.mission_id, missionId)).limit(1);

  return result[0] || null;
};

export const getPlayerMissions = async (userId) => {
  const player = await db.select({ user_id: users.user_id }).from(users)
    .where(eq(users.user_id, userId)).limit(1);

  if (player.length === 0) {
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

  const mission = progression.find((row) => row.mission_id === missionId);

  if (!mission) {
    return { status: "mission_not_found" };
  }

  return { status: "found", mission };
};
