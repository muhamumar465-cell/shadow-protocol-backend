// Reads owned suits and processes purchases and equipment.
import { debitCredits, userExistsInTransaction } from "./userService.js";
import { hasActiveMission, hasMissionAccess } from "./missionService.js";
import { db } from "../db/index.js";
import { asc, eq, and } from "drizzle-orm";
import { suits, users, playerSuits } from "../db/schema.js";

// Return all catalogue suits in ID order.
export const getSuits = async () => {
  return db.select().from(suits).orderBy(asc(suits.suit_id));
};

// Return one catalogue suit, or null if its ID is absent.
export const getSuitById = async (suitId) => {
  const suit = await db.select().from(suits)
    .where(eq(suits.suit_id, suitId)).limit(1);
  return suit[0] || null;
};

// List owned suits and mark the one currently equipped; return null for a missing user.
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

// In one transaction, check eligibility and credits before granting suit ownership.
export const purchaseSuit = async (userId, suitId) => {
  return db.transaction(async (tx) => {
    const suitRows = await tx.select().from(suits)
      .where(eq(suits.suit_id, suitId)).limit(1);
    const suit = suitRows[0];
    if (!(await userExistsInTransaction(tx, userId))) {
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

// Verify ownership and no active mission, then store the selected equipped suit.
export const equipPlayerSuit = async (userId, suitId) => {
  return db.transaction(async (tx) => {
    const user = await findPlayerForEquip(userId, tx);

    if (user.length === 0) {
      return { status: "user_not_found" };
    }

    const suitRows = await tx.select().from(suits)
      .where(eq(suits.suit_id, suitId)).limit(1);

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

// Queries used by the workflows above.

// Read the player's equipped suit ID for the owned-suit response.
const findEquippedSuit = (userId) => {
  return db.select({ equipped_suit_id: users.equipped_suit_id })
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);
};

// Read this player's owned suits with catalogue descriptions and ability fields.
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

// Read ownership of the selected suit inside the purchase or equip transaction.
const findOwnedSuit = (userId, suitId, tx) => {
  return tx.select().from(playerSuits)
    .where(and(
      eq(playerSuits.user_id, userId),
      eq(playerSuits.suit_id, suitId)
    ))
    .limit(1);
};

// Create a suit ownership row with its acquisition time.
const insertPlayerSuit = (userId, suitId, tx) => {
  return tx.insert(playerSuits).values({
    user_id: userId,
    suit_id: suitId,
    acquired_at: new Date().toISOString()
  });
};

// Read the user row so equipping can check its current suit.
const findPlayerForEquip = (userId, tx) => {
  return tx.select()
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);
};

// Persist the selected suit ID on the player's user row.
const updateEquippedSuit = (userId, suitId, tx) => {
  return tx.update(users)
    .set({ equipped_suit_id: suitId })
    .where(eq(users.user_id, userId));
};
