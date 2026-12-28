import { db } from "../db/index.js";
import { and, asc, eq, gte, sql } from "drizzle-orm";
import { abilities, playerAbilities, users } from "../db/schema.js";
import { calculateLevel } from "../utils/missionUtils.js";
import { awardAbilityAchievements } from "./achievementService.js";

const getOwnedAbilityIds = async (userId, database) => {
  const rows = await listOwnedAbilityIds(userId, database);

  return rows.map((row) => row.ability_id);
};

const getAbilityUnlockBlockers = (ability, ownedAbilityIds, level, abilityPoints) => {
  const blockers = [];

  if (level < ability.required_level) {
    blockers.push({
      reason: "insufficient_level",
      required_level: ability.required_level
    });
  }

  const prerequisiteId = ability.prerequisite_ability_id;
  if (prerequisiteId !== null && !ownedAbilityIds.includes(prerequisiteId)) {
    blockers.push({
      reason: "missing_prerequisite",
      ability_id: prerequisiteId
    });
  }

  if (abilityPoints < ability.point_cost) {
    blockers.push({
      reason: "insufficient_ability_points",
      point_cost: ability.point_cost
    });
  }

  return blockers;
};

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
  const ability = await findAbilityRows(abilityId);

  return ability[0] || null;
};

export const getPlayerAbilities = async (userId, branch, type, status) => {
  const user = await findAbilityProgress(userId);

  if (user.length === 0) {
    return null;
  }

  const catalogue = await getAbilities();
  const ownedAbilityIds = await getOwnedAbilityIds(userId);
  const level = calculateLevel(user[0].xp);
  const abilityPoints = user[0].ability_points;

  let playerAbilityList = catalogue.map((ability) => {
    const owned = ownedAbilityIds.includes(ability.ability_id);
    let abilityStatus = "unlocked";
    let unlockBlockers = [];

    if (!owned) {
      unlockBlockers = getAbilityUnlockBlockers(ability, ownedAbilityIds, level, abilityPoints);
      abilityStatus = unlockBlockers.length > 0 ? "locked" : "available";

      for (const blocker of unlockBlockers) {
        if (blocker.reason === "missing_prerequisite") {
          const prerequisite = catalogue.find((row) => row.ability_id === blocker.ability_id);
          blocker.name = prerequisite.name;
        }
      }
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
  return db.transaction(async (tx) => {
    const user = await findAbilityProgressForUnlock(userId, tx);

    if (user.length === 0) {
      return { status: "user_not_found" };
    }

    const abilityRows = await findAbilityRows(abilityId, tx);
    const ability = abilityRows[0];

    if (!ability) {
      return { status: "ability_not_found" };
    }

    const ownedAbilityIds = await getOwnedAbilityIds(userId, tx);
    if (ownedAbilityIds.includes(ability.ability_id)) {
      return { status: "already_unlocked" };
    }

    const level = calculateLevel(user[0].xp);
    const abilityPoints = user[0].ability_points;
    const blockers = getAbilityUnlockBlockers(ability, ownedAbilityIds, level, abilityPoints);

    if (blockers.length > 0) {
      return { status: blockers[0].reason };
    }

    const updated = await debitAbilityPoints(userId, ability.point_cost, tx);

    if (updated.length === 0) {
      return { status: "insufficient_ability_points" };
    }

    const unlockedAt = new Date().toISOString();

    await insertPlayerAbility(userId, abilityId, unlockedAt, tx);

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
};

// Database queries used by the service functions above.

const listOwnedAbilityIds = (userId, connection = db) => {
  return connection.select({ ability_id: playerAbilities.ability_id })
    .from(playerAbilities)
    .where(eq(playerAbilities.user_id, userId));
};

const findAbilityRows = (abilityId, connection = db) => {
  return connection.select().from(abilities)
    .where(eq(abilities.ability_id, abilityId))
    .limit(1);
};

const findAbilityProgress = (userId) => {
  return db.select({ xp: users.xp, ability_points: users.ability_points })
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);
};

const findAbilityProgressForUnlock = (userId, tx) => {
  return tx.select().from(users)
    .where(eq(users.user_id, userId))
    .limit(1);
};

const debitAbilityPoints = (userId, cost, tx) => {
  return tx.update(users)
    .set({ ability_points: sql`${users.ability_points} - ${cost}` })
    .where(and(eq(users.user_id, userId), gte(users.ability_points, cost)))
    .returning({ ability_points: users.ability_points });
};

const insertPlayerAbility = (userId, abilityId, unlockedAt, tx) => {
  return tx.insert(playerAbilities).values({
    user_id: userId,
    ability_id: abilityId,
    unlocked_at: unlockedAt
  });
};
