import { and, eq } from "drizzle-orm";
import { playerMissions } from "../db/schema.js";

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

export const hasPausedMission = async (tx,userId, missionId)=>{
  const rows = await tx.select({attempt_status: playerMissions.attempt_status})
  .from(playerMissions)
  .where(and(
    eq(playerMissions.user_id, userId),
    eq(playerMissions.mission_id, missionId),
    eq(playerMissions.attempt_status, "paused")
  ))
  .limit(1)

  return rows.length > 0
}