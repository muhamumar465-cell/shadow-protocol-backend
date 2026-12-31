// Builds leaderboard results from player progression.
import { eq, count, and } from "drizzle-orm";
import { db } from "../db/index.js";
import { users, achievements, playerAchievements, missions, missionResults } from "../db/schema.js";
import { calculateLevel } from "../utils/progressionUtils.js";

// Rank players by the requested field, break ties consistently, and return the requested limit.
export const getPlayerLeaderboard = async (query) => {
    const playerData = await listPlayerRankingRows();

    const players = playerData.map((player) => ({
        ...player,
        level: calculateLevel(player.xp)
    }));

    players.sort((firstUser, secondUser) => {
        const difference = firstUser[query.sortBy] - secondUser[query.sortBy];
        if (difference !== 0) {
            if (query.order === "desc") return -difference;
            return difference;
        }
        if (firstUser.xp !== secondUser.xp) return secondUser.xp - firstUser.xp;
        if (firstUser.user_id < secondUser.user_id) return -1;
        if (firstUser.user_id > secondUser.user_id) return 1;
        return 0;
    });

    return players.slice(0, query.limit).map((player, index) => ({
        position: index + 1,
        user_id: player.user_id,
        username: player.username,
        level: player.level,
        achievements: player.achievements
    }));
}

// Rank each player's best result for one mission and difficulty, then apply offset and limit.
export const getMissionLeaderboard = async (query) => {
    const mission = await findLeaderboardMission(query.missionId);

    if (mission.length === 0) return null;

    const missionData = await listMissionRankingRows(query.missionId, query.difficulty);

    missionData.sort((first, second) => {
        if (first.score !== second.score) return second.score - first.score;
        if (first.turns_taken !== second.turns_taken) return first.turns_taken - second.turns_taken;
        if (first.damage_received !== second.damage_received) return first.damage_received - second.damage_received;
        if (first.user_id < second.user_id) return -1;
        if (first.user_id > second.user_id) return 1;
        if (first.attempt_id < second.attempt_id) return -1;
        if (first.attempt_id > second.attempt_id) return 1;
        return 0;
    });

    const seenUsers = new Set();
    const bestResults = [];
    for (const result of missionData) {
        if (!seenUsers.has(result.user_id)) {
            seenUsers.add(result.user_id);
            bestResults.push(result);
        }
    }

    const rankedResults = bestResults.map((result, index) => ({
        position: index + 1,
        user_id: result.user_id,
        username: result.username,
        score: result.score,
        rank: result.rank,
        turns_taken: result.turns_taken,
        damage_received: result.damage_received,
        highest_combo: result.highest_combo,
        difficulty: result.difficulty
    }));

    return rankedResults.slice(query.offset, query.offset + query.limit);
};

// Database queries used by the service functions above.

// Read player XP and achievement totals before applying leaderboard ordering.
const listPlayerRankingRows = () => {
  return db.select({
      user_id: users.user_id,
      username: users.username,
      xp: users.xp,
      achievements: count(playerAchievements.achievement_id)
  })
    .from(users)
    .leftJoin(playerAchievements, eq(playerAchievements.user_id, users.user_id))
    .groupBy(users.user_id, users.username, users.xp);
};

// Check that the requested mission exists before building rankings.
const findLeaderboardMission = (missionId) => {
  return db.select({ mission_id: missions.mission_id })
    .from(missions)
    .where(eq(missions.mission_id, missionId))
    .limit(1);
};

// Read result rows for the requested mission and difficulty with player names.
const listMissionRankingRows = (missionId, difficulty) => {
  return db.select({
      attempt_id: missionResults.attempt_id,
      user_id: missionResults.user_id,
      username: users.username,
      turns_taken: missionResults.turns_taken,
      damage_received: missionResults.damage_received,
      difficulty: missionResults.difficulty,
      highest_combo: missionResults.highest_combo,
      score: missionResults.score,
      rank: missionResults.rank
  })
    .from(missionResults)
    .innerJoin(users, eq(missionResults.user_id, users.user_id))
    .where(and(
        eq(missionResults.mission_id, missionId),
        eq(missionResults.difficulty, difficulty)
    ));
};
