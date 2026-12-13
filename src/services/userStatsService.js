import { asc, count, desc, eq } from "drizzle-orm";
import { db } from "../db/connection.js";
import { users, playerAchievements, playerMissions, missionResults } from "../db/schema.js";
import { calculateLevel } from "../utilites/progressionUtils.js";

export const getUserStats = async (userId) => {
  const found = await db.select({
    user_id: users.user_id,
    username: users.username,
    xp: users.xp
  }).from(users).where(eq(users.user_id, userId)).limit(1);

  if (found.length === 0) return null;

  const progress = await db.select({
    mission_id: playerMissions.mission_id,
    completion_count: playerMissions.completion_count
  }).from(playerMissions).where(eq(playerMissions.user_id, userId));

  const results = await db.select({
    mission_id: missionResults.mission_id,
    difficulty: missionResults.difficulty,
    score: missionResults.score,
    rank: missionResults.rank,
    turns_taken: missionResults.turns_taken,
    damage_received: missionResults.damage_received,
    highest_combo: missionResults.highest_combo,
    optional_objective_met: missionResults.optional_objective_met
  }).from(missionResults)
    .where(eq(missionResults.user_id, userId))
    .orderBy(
      desc(missionResults.score),
      asc(missionResults.turns_taken),
      asc(missionResults.damage_received),
      asc(missionResults.attempt_id)
    );

  const achievementRows = await db.select({ total: count(playerAchievements.achievement_id) })
    .from(playerAchievements)
    .where(eq(playerAchievements.user_id, userId));

  let missionsCompleted = 0;
  let totalCompletions = 0;
  for (const row of progress) {
    if (row.completion_count > 0) missionsCompleted += 1;
    totalCompletions += row.completion_count;
  }

  const completionsByDifficulty = { easy: 0, normal: 0, hard: 0 };
  let optionalObjectivesCompleted = 0;
  let highestCombo = 0;
  const bestScores = [];

  for (const result of results) {
    if (result.highest_combo > highestCombo) highestCombo = result.highest_combo;
    if (result.mission_id === 0) continue;

    completionsByDifficulty[result.difficulty] += 1;
    if (result.optional_objective_met === 1) optionalObjectivesCompleted += 1;

    const existingBest = bestScores.find((best) =>
      best.mission_id === result.mission_id && best.difficulty === result.difficulty
    );
    if (!existingBest) {
      bestScores.push({
        mission_id: result.mission_id,
        difficulty: result.difficulty,
        score: result.score,
        rank: result.rank,
        turns_taken: result.turns_taken,
        damage_received: result.damage_received,
        highest_combo: result.highest_combo
      });
    }
  }

  const difficultyOrder = { easy: 0, normal: 1, hard: 2 };
  bestScores.sort((first, second) => {
    if (first.mission_id !== second.mission_id) {
      return first.mission_id - second.mission_id;
    }
    return difficultyOrder[first.difficulty] - difficultyOrder[second.difficulty];
  });

  return {
    user_id: found[0].user_id,
    username: found[0].username,
    level: calculateLevel(found[0].xp),
    achievements: achievementRows[0].total,
    missions_completed: missionsCompleted,
    total_completions: totalCompletions,
    optional_objectives_completed: optionalObjectivesCompleted,
    highest_combo: highestCombo,
    completions_by_difficulty: completionsByDifficulty,
    best_scores: bestScores
  };
};
