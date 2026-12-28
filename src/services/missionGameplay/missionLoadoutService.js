import { and, eq, asc, lte } from "drizzle-orm";
import {
  users,
  playerSuits,
  suits,
  abilities,
  playerAbilities,
  gadgets,
  gadgetUpgrades,
  playerGadgets
} from "../../db/schema.js";

// Snapshot equipped gear and abilities inside the transaction that starts the attempt.
export const getMissionLoadout = async (tx, userId) => {
  const [equippedSuit] = await findEquippedLoadoutSuit(userId, tx);
  if (!equippedSuit) return null;

  const unlockedAbilities = await listLoadoutAbilities(userId, tx);
  const hasCapacityBonus = unlockedAbilities.some(ability => ability.effect_code === "special_gadget_capacity_plus_1");
  const hasCooldownBonus = unlockedAbilities.some(ability => ability.effect_code === "special_cooldown_minus_1");

  // The query returns level-zero gadgets too. Apply purchased upgrades in level order.
  const gadgetRows = await listLoadoutGadgetUpgrades(userId, tx);

  // Join rows repeat the gadget for each upgrade. Fold them into one effective gadget.
  const gadgetsById = {};
  const loadoutGadgets = [];
  for (const row of gadgetRows) {
    const gadget = row.gadget;
    const gadgetId = gadget.gadget_id;
    let effective = gadgetsById[gadgetId];
    if (!effective) {
      effective = {
        code: gadget.gadget_code,
        upgradeLevel: row.upgradeLevel,
        maxCharges: gadget.base_max_charges,
        cooldownTurns: gadget.cooldown_turns,
        rechargeTurns: gadget.recharge_turns,
        effectCodes: [gadget.effect_code]
      };
      gadgetsById[gadgetId] = effective;
      loadoutGadgets.push(effective);
    }

    const upgrade = row.upgrade;
    if (!upgrade) continue;
    // A null override keeps the value from the base gadget or preceding upgrade.
    effective.maxCharges = upgrade.max_charges_override ?? effective.maxCharges;
    effective.cooldownTurns = upgrade.cooldown_turns_override ?? effective.cooldownTurns;
    effective.rechargeTurns = upgrade.recharge_turns_override ?? effective.rechargeTurns;
    effective.effectCodes.push(upgrade.effect_code);
  }

  // Skill bonuses apply after purchased upgrades and exclude the starter launcher.
  for (const gadget of loadoutGadgets) {
    if (gadget.code === "tether_launcher") continue;
    if (hasCapacityBonus) gadget.maxCharges += 1;
    if (hasCooldownBonus) gadget.cooldownTurns = Math.max(1, gadget.cooldownTurns - 1);
  }

  return {
    suit: equippedSuit.suit,
    gadgets: loadoutGadgets,
    abilities: unlockedAbilities
  };
};

// Database queries used by the service functions above.

const findEquippedLoadoutSuit = (userId, tx) => {
  return tx.select({ suit: suits }).from(users)
    .innerJoin(playerSuits, and(eq(playerSuits.user_id, users.user_id), eq(playerSuits.suit_id, users.equipped_suit_id)))
    .innerJoin(suits, eq(suits.suit_id, playerSuits.suit_id))
    .where(eq(users.user_id, userId)).limit(1);
};

export const listLoadoutAbilities = (userId, tx) => {
  return tx
    .select({
      ability_id: abilities.ability_id,
      name: abilities.name,
      effect_code: abilities.effect_code
    })
    .from(playerAbilities)
    .innerJoin(
      abilities,
      eq(playerAbilities.ability_id, abilities.ability_id)
    )
    .where(eq(playerAbilities.user_id, userId));
};

const listLoadoutGadgetUpgrades = (userId, tx) => {
  return tx.select({
    gadgetId: gadgets.gadget_id,
    gadgetName: gadgets.name,
    gadgetEffectCode: gadgets.effect_code,
    maxCharges: gadgets.max_charges,
    cooldown: gadgets.cooldown_turns,
    recharge: gadgets.recharge_turns,
    upgradeLevel: playerGadgets.upgrade_level,
    upgradeEffectCode: gadgetUpgrades.effect_code
  }).from(playerGadgets)
    .innerJoin(gadgets, eq(gadgets.gadget_id, playerGadgets.gadget_id))
    .leftJoin(gadgetUpgrades, and(
      eq(gadgetUpgrades.gadget_id, playerGadgets.gadget_id),
      lte(gadgetUpgrades.level, playerGadgets.upgrade_level)
    ))
    .where(eq(playerGadgets.user_id, userId))
    .orderBy(asc(gadgets.gadget_id), asc(gadgetUpgrades.level));
};
