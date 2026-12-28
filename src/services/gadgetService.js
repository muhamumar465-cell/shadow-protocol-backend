import { debitCredits, userExists } from "./userService.js";
import { hasActiveMission, hasMissionAccess } from "./missionService.js";
import { db } from "../db/index.js";
import { asc, eq, and } from "drizzle-orm";
import { gadgets, gadgetUpgrades, playerGadgets } from "../db/schema.js";

export const getGadgets = async () => {
  return listGadgets();
};

export const getGadgetById = async (gadgetId) => {
  const rows = await findGadgetRows(gadgetId);
  if (rows.length === 0) return null;

  const upgrades = await listGadgetUpgrades(gadgetId);
  return { ...rows[0], upgrades };
};

export const getPlayerGadgets = async (userId) => {
  if (!(await userExists(userId))) {
    return null;
  }

  const owned = await listOwnedGadgets(userId);

  return owned;
};

export const purchaseGadget = async (userId, gadgetId) => {
  return db.transaction(async (tx) => {
    const gadgetRows = await findGadgetRows(gadgetId, tx);
    const gadget = gadgetRows[0];
    if (!(await userExists(userId, tx))) {
      return { status: "user_not_found" };
    }
    if (!gadget) {
      return { status: "gadget_not_found" };
    }

    if (await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }

    const existing = await findOwnedGadget(userId, gadgetId, tx);

    if (existing.length > 0) {
      return { status: "already_owned" };
    }

    if (gadget.unlock_at_mission_id !== null) {
      const missionUnlocked = await hasMissionAccess(tx, userId, gadget.unlock_at_mission_id);
      if (!missionUnlocked) {
        return { status: "locked" };
      }
    }

    const credits = await debitCredits(tx, userId, gadget.price_credits);
    if (credits === null) {
      return { status: "insufficient_credits" };
    }

    await insertPlayerGadget(userId, gadgetId, tx);
    return { status: "purchased", credits };
  });
};

export const upgradeGadget = async (userId, gadgetId) => {
  return db.transaction(async (tx) => {
    if (!(await userExists(userId, tx))) return { status: "user_not_found" };

    const gadget = await findGadgetId(gadgetId, tx);
    if (gadget.length === 0) return { status: "gadget_not_found" };

    const owned = await findOwnedGadget(userId, gadgetId, tx);
    if (owned.length === 0) return { status: "not_owned" };

    if (await hasActiveMission(tx, userId)) {
      return { status: "active_mission" };
    }

    const nextLevel = owned[0].upgrade_level + 1;
    const nextUpgrade = await findGadgetUpgrade(gadgetId, nextLevel, tx);
    if (nextUpgrade.length === 0) return { status: "max_level" };

    const credits = await debitCredits(tx, userId, nextUpgrade[0].price_credits);
    if (credits === null) {
      return { status: "insufficient_credits" };
    }

    await updateOwnedGadgetLevel(userId, gadgetId, nextLevel, tx);

    return {
      status: "upgraded",
      upgraded_function: nextUpgrade[0].function,
      upgraded_level: nextLevel,
      credits
    };
  });
};

// Database queries used by the service functions above.

const listGadgets = () => {
  return db.select().from(gadgets).orderBy(asc(gadgets.gadget_id));
};

const findGadgetRows = (gadgetId, connection = db) => {
  return connection.select().from(gadgets).where(eq(gadgets.gadget_id, gadgetId)).limit(1);
};

const listGadgetUpgrades = (gadgetId) => {
  return db.select().from(gadgetUpgrades)
    .where(eq(gadgetUpgrades.gadget_id, gadgetId)).orderBy(asc(gadgetUpgrades.level));
};

const listOwnedGadgets = (userId) => {
  return db.select().from(playerGadgets)
    .innerJoin(gadgets, eq(playerGadgets.gadget_id, gadgets.gadget_id))
    .where(eq(playerGadgets.user_id, userId))
    .orderBy(asc(gadgets.gadget_id));
};

const findOwnedGadget = (userId, gadgetId, tx) => {
  return tx.select().from(playerGadgets)
    .where(and(
      eq(playerGadgets.user_id, userId),
      eq(playerGadgets.gadget_id, gadgetId)
    ))
    .limit(1);
};

const insertPlayerGadget = (userId, gadgetId, tx) => {
  return tx.insert(playerGadgets).values({
    user_id: userId,
    gadget_id: gadgetId,
    upgrade_level: 0
  });
};

const findGadgetId = (gadgetId, tx) => {
  return tx.select({ gadget_id: gadgets.gadget_id }).from(gadgets)
    .where(eq(gadgets.gadget_id, gadgetId)).limit(1);
};

const findGadgetUpgrade = (gadgetId, nextLevel, tx) => {
  return tx.select().from(gadgetUpgrades)
    .where(and(eq(gadgetUpgrades.gadget_id, gadgetId), eq(gadgetUpgrades.level, nextLevel)))
    .limit(1);
};

const updateOwnedGadgetLevel = (userId, gadgetId, nextLevel, tx) => {
  return tx.update(playerGadgets)
    .set({ upgrade_level: nextLevel })
    .where(and(eq(playerGadgets.user_id, userId), eq(playerGadgets.gadget_id, gadgetId)));
};
