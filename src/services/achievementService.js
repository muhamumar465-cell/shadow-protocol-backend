import { and, asc, count, eq, inArray } from "drizzle-orm";
import { db } from "../db/connection.js";
import { abilities, achievements, playerAbilities, playerAchievements, users } from "../db/schema.js";

// The caller supplies its transaction so awards cannot outlive a failed unlock.
export const awardAbilityAchievements = async (tx, userId, unlockedAt) => {
  const branches = await tx.select({
    branch: abilities.branch,
    total: count(abilities.ability_id),
    unlocked: count(playerAbilities.ability_id)
  }).from(abilities)
    .leftJoin(playerAbilities, and(
      eq(playerAbilities.ability_id, abilities.ability_id),
      eq(playerAbilities.user_id, userId)
    ))
    .groupBy(abilities.branch);

  const achievementCodes = [];
  if (branches.some((branch) => branch.unlocked === branch.total)) {
    achievementCodes.push("skilled_operative");
  }
  // Count the actual catalogue, which currently contains the 12 seeded abilities.
  if (branches.length > 0 && branches.every((branch) => branch.unlocked === branch.total)) {
    achievementCodes.push("master_operative");
  }
  if (achievementCodes.length === 0) return [];

  const eligible = await tx.select({
    achievement_id: achievements.achievement_id,
    name: achievements.name
  }).from(achievements)
    .where(inArray(achievements.achievement_code, achievementCodes))
    .orderBy(asc(achievements.achievement_id));

  const achievementsUnlocked = [];
  for (const achievement of eligible) {
    const awarded = await tx.insert(playerAchievements).values({
      user_id: userId,
      achievement_id: achievement.achievement_id,
      unlocked_at: unlockedAt
    }).onConflictDoNothing({
      target: [playerAchievements.user_id, playerAchievements.achievement_id]
    }).returning({ achievement_id: playerAchievements.achievement_id });

    if (awarded.length > 0) achievementsUnlocked.push(achievement);
  }
  return achievementsUnlocked;
};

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
