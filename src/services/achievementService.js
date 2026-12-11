import { and, asc, eq } from "drizzle-orm";
import { db } from "../db/connection.js";
import { achievements, playerAchievements, users } from "../db/schema.js";

export const getAchievements = async () => {
  return db.select({
    achievement_id: achievements.achievement_id,
    name: achievements.name,
    description: achievements.description,
    category: achievements.category
  }).from(achievements).orderBy(asc(achievements.achievement_id));
};

export const getPlayerAchievements = async (userId) => {
  const user = await db.select({ equipped_title_id: users.equipped_title_id })
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  if (user.length === 0) {
    return null;
  }

  const unlocked = await db.select({
    achievement_id: achievements.achievement_id,
    name: achievements.name,
    description: achievements.description,
    category: achievements.category,
    unlocked_at: playerAchievements.unlocked_at
  }).from(playerAchievements)
    .innerJoin(achievements, eq(playerAchievements.achievement_id, achievements.achievement_id))
    .where(eq(playerAchievements.user_id, userId))
    .orderBy(asc(achievements.achievement_id));

  return unlocked.map((achievement) => ({
    ...achievement,
    is_equipped: achievement.achievement_id === user[0].equipped_title_id
  }));
};

export const equipAchievementTitle = async (userId, achievementId) => {
  return db.transaction(async (tx) => {
    const user = await tx.select({ equipped_title_id: users.equipped_title_id })
      .from(users)
      .where(eq(users.user_id, userId))
      .limit(1);

    if (user.length === 0) {
      return { status: "user_not_found" };
    }

    const achievement = await tx.select({
      achievement_id: achievements.achievement_id,
      name: achievements.name
    }).from(achievements)
      .where(eq(achievements.achievement_id, achievementId))
      .limit(1);

    if (achievement.length === 0) {
      return { status: "achievement_not_found" };
    }

    const unlocked = await tx.select({ achievement_id: playerAchievements.achievement_id })
      .from(playerAchievements)
      .where(and(
        eq(playerAchievements.user_id, userId),
        eq(playerAchievements.achievement_id, achievementId)
      ))
      .limit(1);

    if (unlocked.length === 0) {
      return { status: "achievement_not_owned" };
    }

    if (user[0].equipped_title_id !== achievementId) {
      await tx.update(users)
        .set({ equipped_title_id: achievementId })
        .where(eq(users.user_id, userId));
    }

    return { status: "equipped", achievement: achievement[0] };
  });
};
