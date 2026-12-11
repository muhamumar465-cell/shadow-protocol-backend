import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db } from "../db/connection.js";
import { suits, playerSuits, playerMissions, users } from "../db/schema.js";

export const getSuits = async () => {
  const allSuits = await db.select().from(suits).orderBy(asc(suits.suit_id));
  return allSuits;
};

export const getSuitById = async (suitId) => {
  const suit = await db.select().from(suits)
    .where(eq(suits.suit_id, suitId))
    .limit(1);
  return suit[0] || null;
};

export const getPlayerSuits = async (userId) => {
  const user = await db.select({ equipped_suit_id: users.equipped_suit_id })
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  if (user.length === 0) {
    return null;
  }

  const ownedSuits = await db.select({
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

  return ownedSuits.map((suit) => ({
    ...suit,
    is_equipped: suit.suit_id === user[0].equipped_suit_id
  }));
};

export const purchaseSuit = async (userId, suitId) => {
  return db.transaction(async (tx) => {
    const suitRows = await tx.select().from(suits)
      .where(eq(suits.suit_id, suitId)).limit(1);
    const suit = suitRows[0];
    const user = await tx.select()
      .from(users)
      .where(eq(users.user_id, userId))
      .limit(1);

    if (user.length === 0) {
      return { status: "user_not_found" };
    }
    if (!suit) {
      return { status: "suit_not_found" };
    }

    const activeMission = await tx.select({ mission_id: playerMissions.mission_id })
      .from(playerMissions)
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.attempt_status, "active")
      ))
      .limit(1);

    if (activeMission.length > 0) {
      return { status: "active_mission" };
    }

    const existing = await tx.select().from(playerSuits)
      .where(and(
        eq(playerSuits.user_id, userId),
        eq(playerSuits.suit_id, suitId)
      ))
      .limit(1);

    if (existing.length > 0) {
      return { status: "already_owned" };
    }

    if (suit.unlock_at_mission_id !== null) {
      const unlockedMission = await tx.select()
        .from(playerMissions)
        .where(and(
          eq(playerMissions.user_id, userId),
          eq(playerMissions.mission_id, suit.unlock_at_mission_id)
        ))
        .limit(1);

      if (unlockedMission.length === 0) {
        return { status: "locked" };
      }
    }

    const updated = await tx.update(users)
      .set({ credits: sql`${users.credits} - ${suit.price_credits}` })
      .where(and(eq(users.user_id, userId), gte(users.credits, suit.price_credits)))
      .returning({ credits: users.credits });

    if (updated.length === 0) {
      return { status: "insufficient_credits" };
    }

    await tx.insert(playerSuits).values({
      user_id: userId,
      suit_id: suitId,
      acquired_at: new Date().toISOString()
    });

    return { status: "purchased", suit, credits: updated[0].credits };
  });
};

export const equipPlayerSuit = async (userId, suitId) => {
  return db.transaction(async (tx) => {
    const user = await tx.select()
      .from(users)
      .where(eq(users.user_id, userId))
      .limit(1);

    if (user.length === 0) {
      return { status: "user_not_found" };
    }

    const suitRows = await tx.select().from(suits)
      .where(eq(suits.suit_id, suitId))
      .limit(1);

    if (suitRows.length === 0) {
      return { status: "suit_not_found" };
    }

    const owned = await tx.select().from(playerSuits)
      .where(and(eq(playerSuits.user_id, userId), eq(playerSuits.suit_id, suitId)))
      .limit(1);

    if (owned.length === 0) {
      return { status: "not_owned" };
    }

    const activeMission = await tx.select({ mission_id: playerMissions.mission_id })
      .from(playerMissions)
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.attempt_status, "active")
      ))
      .limit(1);

    if (activeMission.length > 0) {
      return { status: "active_mission" };
    }

    if (user[0].equipped_suit_id === suitId) {
      return { status: "equipped", suit: suitRows[0] };
    }

    await tx.update(users)
      .set({ equipped_suit_id: suitId })
      .where(eq(users.user_id, userId));

    return { status: "equipped", suit: suitRows[0] };
  });
};
