import { debitCredits, userExists } from "./userService.js";
import { hasActiveMission, hasMissionAccess } from "./missionService.js";
import { db } from "../db/index.js";
import { asc, eq, and } from "drizzle-orm";
import { suits, users, playerSuits } from "../db/schema.js";

export const getSuits = async () => {
  const allSuits = await listSuits();
  return allSuits;
};

export const getSuitById = async (suitId) => {
  const suit = await findSuitRows(suitId);
  return suit[0] || null;
};

export const getPlayerSuits = async (userId) => {
  const user = await findEquippedSuit(userId);

  if (user.length === 0) {
    return null;
  }

  const ownedSuits = await listOwnedSuits(userId);

  return ownedSuits.map((suit) => ({
    ...suit,
    is_equipped: suit.suit_id === user[0].equipped_suit_id
  }));
};

export const purchaseSuit = async (userId, suitId) => {
  return db.transaction(async (tx) => {
    const suitRows = await findSuitRows(suitId, tx);
    const suit = suitRows[0];
    if (!(await userExists(userId, tx))) {
      return { status: "user_not_found" };
    }
    if (!suit) {
      return { status: "suit_not_found" };
    }

    if (await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }

    const existing = await findOwnedSuit(userId, suitId, tx);

    if (existing.length > 0) {
      return { status: "already_owned" };
    }

    if (suit.unlock_at_mission_id !== null) {
      const missionUnlocked = await hasMissionAccess(tx, userId, suit.unlock_at_mission_id);
      if (!missionUnlocked) {
        return { status: "locked" };
      }
    }

    const credits = await debitCredits(tx, userId, suit.price_credits);
    if (credits === null) {
      return { status: "insufficient_credits" };
    }

    await insertPlayerSuit(userId, suitId, tx);

    return { status: "purchased", suit, credits };
  });
};

export const equipPlayerSuit = async (userId, suitId) => {
  return db.transaction(async (tx) => {
    const user = await findPlayerForEquip(userId, tx);

    if (user.length === 0) {
      return { status: "user_not_found" };
    }

    const suitRows = await findSuitRows(suitId, tx);

    if (suitRows.length === 0) {
      return { status: "suit_not_found" };
    }

    const owned = await findOwnedSuit(userId, suitId, tx);

    if (owned.length === 0) {
      return { status: "not_owned" };
    }

    if (await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }

    if (user[0].equipped_suit_id === suitId) {
      return { status: "equipped", suit: suitRows[0] };
    }

    await updateEquippedSuit(userId, suitId, tx);

    return { status: "equipped", suit: suitRows[0] };
  });
};

// Database queries used by the service functions above.

const listSuits = () => {
  return db.select().from(suits).orderBy(asc(suits.suit_id));
};

const findSuitRows = (suitId, connection = db) => {
  return connection.select().from(suits)
    .where(eq(suits.suit_id, suitId))
    .limit(1);
};

const findEquippedSuit = (userId) => {
  return db.select({ equipped_suit_id: users.equipped_suit_id })
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);
};

const listOwnedSuits = (userId) => {
  return db.select({
    suit_id: suits.suit_id,
    suit_code: suits.suit_code,
    name: suits.name,
    description: suits.description,
    ability_name: suits.ability_name,
    ability_description: suits.ability_description,
    effect_code: suits.effect_code,
    ability_cooldown_turns: suits.ability_cooldown_turns,
  }).from(playerSuits)
    .innerJoin(suits, eq(playerSuits.suit_id, suits.suit_id))
    .where(eq(playerSuits.user_id, userId))
    .orderBy(asc(suits.suit_id));
};

const findOwnedSuit = (userId, suitId, tx) => {
  return tx.select().from(playerSuits)
    .where(and(
      eq(playerSuits.user_id, userId),
      eq(playerSuits.suit_id, suitId)
    ))
    .limit(1);
};

const insertPlayerSuit = (userId, suitId, tx) => {
  return tx.insert(playerSuits).values({
    user_id: userId,
    suit_id: suitId,
    acquired_at: new Date().toISOString()
  });
};

const findPlayerForEquip = (userId, tx) => {
  return tx.select()
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);
};

const updateEquippedSuit = (userId, suitId, tx) => {
  return tx.update(users)
    .set({ equipped_suit_id: suitId })
    .where(eq(users.user_id, userId));
};
