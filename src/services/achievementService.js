// Reads and grants achievements and manages equipped titles.
import { db } from "../db/index.js";
import { and, eq, count, asc, inArray } from "drizzle-orm";
import { abilities, playerAbilities, achievements, playerAchievements, users } from "../db/schema.js";

// The caller supplies its transaction so awards cannot outlive a failed unlock.
export const awardAbilityAchievements = async (tx, userId, unlockedAt) => {
  const branches = await listAbilityBranchCounts(userId, tx);

  const achievementCodes = [];
  if (branches.some((branch) => branch.unlocked === branch.total)) {
    achievementCodes.push("skilled_operative");
  }
  // Count the actual catalogue, which currently contains the 12 seeded abilities.
  if (branches.length > 0 && branches.every((branch) => branch.unlocked === branch.total)) {
    achievementCodes.push("master_operative");
  }
  if (achievementCodes.length === 0) return [];

  const eligible = await listAchievementsByCodes(achievementCodes, tx);

  const achievementsUnlocked = [];
  for (const achievement of eligible) {
    const granted = await grantAchievement(tx, userId, achievement.achievement_id, unlockedAt);
    if (granted) achievementsUnlocked.push(achievement);
  }
  return achievementsUnlocked;
};

// The caller owns eligibility and supplies its transaction. Return true only
// for a new unlock so response lists never repeat an owned achievement.
export const grantAchievement = async (tx, userId, achievementId, unlockedAt) => {
  const rows = await tx.insert(playerAchievements).values({
    user_id: userId,
    achievement_id: achievementId,
    unlocked_at: unlockedAt
  }).onConflictDoNothing({
    target: [playerAchievements.user_id, playerAchievements.achievement_id]
  }).returning({ achievement_id: playerAchievements.achievement_id });

  return rows.length > 0;
};

// List catalogue achievements without changing player progress.
export const getAchievements = async () => {
  return db.select({
    achievement_id: achievements.achievement_id,
    name: achievements.name,
    description: achievements.description,
    category: achievements.category
  }).from(achievements).orderBy(asc(achievements.achievement_id));
};

// List this player's earned achievements and mark the currently equipped title; return null if the user is missing.
export const getPlayerAchievements = async (userId) => {
  const user = await db.select({ equipped_title_id: users.equipped_title_id })
    .from(users).where(eq(users.user_id, userId)).limit(1);

  if (user.length === 0) {
    return null;
  }

  const unlocked = await listOwnedAchievements(userId);

  return unlocked.map((achievement) => ({
    ...achievement,
    is_equipped: achievement.achievement_id === user[0].equipped_title_id
  }));
};

// Check that the player owns this achievement before storing it as the equipped title.
export const equipAchievementTitle = async (userId, achievementId) => {
  return db.transaction(async (tx) => {
    const user = await tx.select({ equipped_title_id: users.equipped_title_id })
      .from(users).where(eq(users.user_id, userId)).limit(1);

    if (user.length === 0) {
      return { status: "user_not_found" };
    }

    const achievement = await findTitle(achievementId, tx);

    if (achievement.length === 0) {
      return { status: "achievement_not_found" };
    }

    const unlocked = await findOwnedAchievement(userId, achievementId, tx);

    if (unlocked.length === 0) {
      return { status: "achievement_not_owned" };
    }

    if (user[0].equipped_title_id !== achievementId) {
      await updateEquippedTitle(userId, achievementId, tx);
    }

    return { status: "equipped", achievement: achievement[0] };
  });
};

// Database queries used by the service functions above.

// Count catalogue and unlocked abilities per branch to identify ability achievements.
const listAbilityBranchCounts = (userId, tx) => {
  return tx.select({
    branch: abilities.branch,
    total: count(abilities.ability_id),
    unlocked: count(playerAbilities.ability_id)
  }).from(abilities)
    .leftJoin(playerAbilities, and(
      eq(playerAbilities.ability_id, abilities.ability_id),
      eq(playerAbilities.user_id, userId)
    ))
    .groupBy(abilities.branch);
};

// Read catalogue IDs and names for the achievement codes eligible for a new award.
const listAchievementsByCodes = (achievementCodes, tx) => {
  return tx.select({
    achievement_id: achievements.achievement_id,
    name: achievements.name
  }).from(achievements)
    .where(inArray(achievements.achievement_code, achievementCodes))
    .orderBy(asc(achievements.achievement_id));
};

// Join earned achievements to their catalogue descriptions for this player.
const listOwnedAchievements = (userId) => {
  return db.select({
    achievement_id: achievements.achievement_id,
    name: achievements.name,
    description: achievements.description,
    category: achievements.category,
    unlocked_at: playerAchievements.unlocked_at
  }).from(playerAchievements)
    .innerJoin(achievements, eq(playerAchievements.achievement_id, achievements.achievement_id))
    .where(eq(playerAchievements.user_id, userId))
    .orderBy(asc(achievements.achievement_id));
};

// Read the selected achievement's catalogue ID and name inside the transaction.
const findTitle = (achievementId, tx) => {
  return tx.select({
    achievement_id: achievements.achievement_id,
    name: achievements.name
  }).from(achievements)
    .where(eq(achievements.achievement_id, achievementId))
    .limit(1);
};

// Check whether this player has already earned the selected achievement.
const findOwnedAchievement = (userId, achievementId, tx) => {
  return tx.select({ achievement_id: playerAchievements.achievement_id })
    .from(playerAchievements)
    .where(and(
      eq(playerAchievements.user_id, userId),
      eq(playerAchievements.achievement_id, achievementId)
    ))
    .limit(1);
};

// Store the chosen achievement ID on the player's user row.
const updateEquippedTitle = (userId, achievementId, tx) => {
  return tx.update(users)
    .set({ equipped_title_id: achievementId })
    .where(eq(users.user_id, userId));
};
