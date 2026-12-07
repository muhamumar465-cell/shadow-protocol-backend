import { and, asc, eq, gte, sql } from "drizzle-orm";
import { db } from "../db/connection.js";
import { gadgets, gadgetUpgrades, playerGadgets, playerMissions, users } from "../db/schema.js";

export const getGadgets = async () => {
  return db.select().from(gadgets).orderBy(asc(gadgets.display_order));
};

export const getGadgetById = async (gadgetId) => {
  const rows = await db.select().from(gadgets).where(eq(gadgets.gadget_id, gadgetId)).limit(1);
  if (rows.length === 0) return null;

  const upgrades = await db.select().from(gadgetUpgrades)
    .where(eq(gadgetUpgrades.gadget_id, gadgetId)).orderBy(asc(gadgetUpgrades.level));
  return { ...rows[0], upgrades };
};

export const getPlayerGadgets = async (userId) => {
  const user = await db.select()
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  if (user.length === 0) {
    return null;
  }

  const owned = await db.select().from(playerGadgets)
    .innerJoin(gadgets, eq(playerGadgets.gadget_id, gadgets.gadget_id))
    .where(eq(playerGadgets.user_id, userId))
    .orderBy(asc(gadgets.display_order));

  return owned;
};

export const purchaseGadget = async (userId, gadgetId) => {
  return db.transaction(async (tx) => {
  const gadgetRows = await tx.select().from(gadgets)
    .where(eq(gadgets.gadget_id, gadgetId)).limit(1);
  const gadget = gadgetRows[0];
  const user = await tx.select()
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  if (user.length === 0) {
    return { status: "user_not_found" };
  }

  if (!gadget) {
    return { status: "gadget_not_found" };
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

  const existing = await tx.select().from(playerGadgets)
    .where(and(
      eq(playerGadgets.user_id, userId),
      eq(playerGadgets.gadget_id, gadgetId)
    ))
    .limit(1);

  if (existing.length > 0) {
    return { status: "already_owned" };
  }

  if (gadget.unlock_at_mission_id !== null) {
    const unlockedMission = await tx.select()
      .from(playerMissions)
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.mission_id, gadget.unlock_at_mission_id)
      ))
      .limit(1);

    if (unlockedMission.length === 0) {
      return { status: "locked" };
    }
  }

    const updated = await tx.update(users)
      .set({ credits: sql`${users.credits} - ${gadget.price_credits}` })
      .where(and(eq(users.user_id, userId), gte(users.credits, gadget.price_credits)))
      .returning({ credits: users.credits });

    if (updated.length === 0) {
      return { status: "insufficient_credits" };
    }

    await tx.insert(playerGadgets).values({
      user_id: userId,
      gadget_id: gadgetId,
      upgrade_level: 0
    });
    return { status: "purchased", credits: updated[0].credits };
  });
};

export const upgradeGadget = async (userId, gadgetId) => {
  return db.transaction(async (tx) => {
    const user = await tx.select({ user_id: users.user_id }).from(users)
      .where(eq(users.user_id, userId)).limit(1);
    if (user.length === 0) return { status: "user_not_found" };

    const gadget = await tx.select({ gadget_id: gadgets.gadget_id }).from(gadgets)
      .where(eq(gadgets.gadget_id, gadgetId)).limit(1);
    if (gadget.length === 0) return { status: "gadget_not_found" };

    const owned = await tx.select().from(playerGadgets)
      .where(and(eq(playerGadgets.user_id, userId), eq(playerGadgets.gadget_id, gadgetId)))
      .limit(1);
    if (owned.length === 0) return { status: "not_owned" };

    const activeMission = await tx.select({ mission_id: playerMissions.mission_id })
      .from(playerMissions)
      .where(and(eq(playerMissions.user_id, userId), eq(playerMissions.attempt_status, "active")))
      .limit(1);
    if (activeMission.length > 0) return { status: "active_mission" };

    const nextLevel = owned[0].upgrade_level + 1;
    const nextUpgrade = await tx.select().from(gadgetUpgrades)
      .where(and(eq(gadgetUpgrades.gadget_id, gadgetId), eq(gadgetUpgrades.level, nextLevel)))
      .limit(1);
    if (nextUpgrade.length === 0) return { status: "max_level" };

    const paid = await tx.update(users)
      .set({ credits: sql`${users.credits} - ${nextUpgrade[0].price_credits}` })
      .where(and(eq(users.user_id, userId), gte(users.credits, nextUpgrade[0].price_credits)))
      .returning({ credits: users.credits });
    if (paid.length === 0) return { status: "insufficient_credits" };

    await tx.update(playerGadgets)
      .set({ upgrade_level: nextLevel })
      .where(and(eq(playerGadgets.user_id, userId), eq(playerGadgets.gadget_id, gadgetId)));

    return { status: "upgraded", upgraded_function: nextUpgrade[0].function, upgraded_level: nextLevel, credits: paid[0].credits };
  });
};
