import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db } from "../db/connection.js";
import { abilities, playerAbilities, users } from "../db/schema.js";
import { calculateLevel } from "../utilites/progressionUtils.js";
import { awardAbilityAchievements } from "./achievementService.js";
import { isDatabaseBusy } from "../utilites/databaseUtils.js";

export const getAbilities = async (branch, type) => {
  const filters = [];

  if (branch) {
    filters.push(eq(abilities.branch, branch));
  }

  if (type) {
    filters.push(eq(abilities.type, type));
  }

  let query = db.select().from(abilities);

  if (filters.length > 0) {
    query = query.where(and(...filters));
  }

  return query.orderBy(asc(abilities.ability_id));
};

export const getAbilityById = async (abilityId) => {
  const ability = await db.select().from(abilities)
    .where(eq(abilities.ability_id, abilityId))
    .limit(1);

  return ability[0] || null;
};

export const getPlayerAbilities = async (userId, branch, type, status) => {
  const user = await db.select({ xp: users.xp, ability_points: users.ability_points })
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  if (user.length === 0) {
    return null;
  }

  const catalogue = await getAbilities();
  const ownedAbilities = await db.select().from(playerAbilities)
    .where(eq(playerAbilities.user_id, userId));
  const level = calculateLevel(user[0].xp);
  const abilityPoints = user[0].ability_points;

  let playerAbilityList = catalogue.map((ability) => {
    const owned = ownedAbilities.find((row) => row.ability_id === ability.ability_id);
    const prerequisite = ownedAbilities.find((row) => row.ability_id === ability.prerequisite_ability_id);
    const unlockBlockers = [];

    if (!owned) {
      if (level < ability.required_level) {
        unlockBlockers.push({
          reason: "insufficient_level",
          required_level: ability.required_level
        });
      }

      if (ability.prerequisite_ability_id !== null && !prerequisite) {
        const prerequisiteAbility = catalogue.find((row) => row.ability_id === ability.prerequisite_ability_id);
        unlockBlockers.push({
          reason: "missing_prerequisite",
          ability_id: prerequisiteAbility.ability_id,
          name: prerequisiteAbility.name
        });
      }

      if (abilityPoints < ability.point_cost) {
        unlockBlockers.push({
          reason: "insufficient_ability_points",
          point_cost: ability.point_cost
        });
      }
    }

    let abilityStatus = "available";

    if (owned) {
      abilityStatus = "unlocked";
    } else if (unlockBlockers.length > 0) {
      abilityStatus = "locked";
    }

    return {
      ability_id: ability.ability_id,
      name: ability.name,
      branch: ability.branch,
      type: ability.type,
      status: abilityStatus,
      unlock_blockers: unlockBlockers
    };
  });

  if (branch) {
    playerAbilityList = playerAbilityList.filter((ability) => ability.branch === branch);
  }

  if (type) {
    playerAbilityList = playerAbilityList.filter((ability) => ability.type === type);
  }

  if (status === "not_unlocked") {
    playerAbilityList = playerAbilityList.filter((ability) => ability.status !== "unlocked");
  } else if (status) {
    playerAbilityList = playerAbilityList.filter((ability) => ability.status === status);
  }

  return {
    user_id: userId,
    level,
    ability_points: abilityPoints,
    abilities: playerAbilityList
  };
};

export const unlockPlayerAbility = async (userId, abilityId) => {
  try {
    return await db.transaction(async (tx) => {
      const user = await tx.select().from(users)
        .where(eq(users.user_id, userId))
        .limit(1);

      if (user.length === 0) {
        return { status: "user_not_found" };
      }

      const abilityRows = await tx.select().from(abilities)
        .where(eq(abilities.ability_id, abilityId))
        .limit(1);
      const ability = abilityRows[0];

      if (!ability) {
        return { status: "ability_not_found" };
      }

      const existing = await tx.select().from(playerAbilities)
        .where(and(
          eq(playerAbilities.user_id, userId),
          eq(playerAbilities.ability_id, abilityId)
        ))
        .limit(1);

      if (existing.length > 0) {
        return { status: "already_unlocked" };
      }

      const level = calculateLevel(user[0].xp);

      if (level < ability.required_level) {
        return { status: "insufficient_level" };
      }

      if (ability.prerequisite_ability_id !== null) {
        const prerequisite = await tx.select().from(playerAbilities)
          .where(and(
            eq(playerAbilities.user_id, userId),
            eq(playerAbilities.ability_id, ability.prerequisite_ability_id)
          ))
          .limit(1);

        if (prerequisite.length === 0) {
          return { status: "missing_prerequisite" };
        }
      }

      const updated = await tx.update(users)
        .set({ ability_points: sql`${users.ability_points} - ${ability.point_cost}` })
        .where(and(eq(users.user_id, userId), gte(users.ability_points, ability.point_cost)))
        .returning({ ability_points: users.ability_points });

      if (updated.length === 0) {
        return { status: "insufficient_ability_points" };
      }

      const unlockedAt = new Date().toISOString();

      await tx.insert(playerAbilities).values({
        user_id: userId,
        ability_id: abilityId,
        unlocked_at: unlockedAt
      });

      const achievementsUnlocked = await awardAbilityAchievements(tx, userId, unlockedAt);

      return {
        status: "unlocked",
        ability: {
          ...ability,
          prerequisite_satisfied: true,
          is_unlocked: true,
          status: "unlocked",
          unlock_blockers: [],
          unlocked_at: unlockedAt
        },
        level,
        ability_points: updated[0].ability_points,
        achievements_unlocked: achievementsUnlocked
      };
    });
  } catch (error) {
    if (isDatabaseBusy(error)) {
      return { status: "unlock_conflict" };
    }

    throw error;
  }
};
