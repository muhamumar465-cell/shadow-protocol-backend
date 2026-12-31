// Builds the effective equipped suit, gadgets, and abilities for a new attempt.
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
    const gadgetId = row.gadgetId;
    let effective = gadgetsById[gadgetId];

    if (!effective) {
      effective = {
        code: row.gadgetCode,
        upgradeLevel: row.upgradeLevel,
        maxCharges: row.maxCharges,
        cooldownTurns: row.cooldownTurns,
        rechargeTurns: row.rechargeTurns,
        effectCodes: [row.gadgetEffectCode]
      };

      gadgetsById[gadgetId] = effective;
      loadoutGadgets.push(effective);
    }

    if (row.upgradeEffectCode) {
      // Overrides are final values at that level. Null keeps the previous value.
      if (row.maxChargesOverride !== null) effective.maxCharges = row.maxChargesOverride;
      if (row.cooldownTurnsOverride !== null) effective.cooldownTurns = row.cooldownTurnsOverride;
      if (row.rechargeTurnsOverride !== null) effective.rechargeTurns = row.rechargeTurnsOverride;
      effective.effectCodes.push(row.upgradeEffectCode);
    }
  }

  // Skill bonuses apply after purchased upgrades and exclude the starter launcher.
  for (const gadget of loadoutGadgets) {
    if (gadget.code === "tether_launcher") continue;
    if (hasCapacityBonus) gadget.maxCharges += 1;
    // Zero means no cooldown; positive cooldowns cannot be reduced below one.
    if (hasCooldownBonus && gadget.cooldownTurns > 0) {
      gadget.cooldownTurns = Math.max(1, gadget.cooldownTurns - 1);
    }
  }

  return {
    suit: equippedSuit.suit,
    gadgets: loadoutGadgets,
    abilities: unlockedAbilities
  };
};

// Database queries used by the service functions above.

// Read the suit this player owns and currently has equipped.
const findEquippedLoadoutSuit = (userId, tx) => {
  return tx.select({ suit: suits }).from(users)
    .innerJoin(playerSuits, and(eq(playerSuits.user_id, users.user_id), eq(playerSuits.suit_id, users.equipped_suit_id)))
    .innerJoin(suits, eq(suits.suit_id, playerSuits.suit_id))
    .where(eq(users.user_id, userId)).limit(1);
};

// Read the player's unlocked ability codes and effects for the attempt snapshot.
export const listLoadoutAbilities = (userId, tx) => {
  return tx
    .select({
      ability_code: abilities.ability_code,
      type: abilities.type,
      effect_code: abilities.effect_code
    })
    .from(playerAbilities)
    .innerJoin(
      abilities,
      eq(playerAbilities.ability_id, abilities.ability_id)
    )
    .where(eq(playerAbilities.user_id, userId));
};

// Read every owned gadget and its purchased upgrades in level order so overrides can be folded into one effective gadget.
const listLoadoutGadgetUpgrades = (userId, tx) => {
  return tx.select({
    gadgetId: gadgets.gadget_id,
    gadgetCode: gadgets.gadget_code,
    gadgetEffectCode: gadgets.effect_code,
    maxCharges: gadgets.base_max_charges,
    cooldownTurns: gadgets.cooldown_turns,
    rechargeTurns: gadgets.recharge_turns,
    upgradeLevel: playerGadgets.upgrade_level,
    upgradeEffectCode: gadgetUpgrades.effect_code,
    maxChargesOverride: gadgetUpgrades.max_charges_override,
    cooldownTurnsOverride: gadgetUpgrades.cooldown_turns_override,
    rechargeTurnsOverride: gadgetUpgrades.recharge_turns_override
  }).from(playerGadgets)
    .innerJoin(gadgets, eq(gadgets.gadget_id, playerGadgets.gadget_id))
    .leftJoin(gadgetUpgrades, and(
      eq(gadgetUpgrades.gadget_id, playerGadgets.gadget_id),
      lte(gadgetUpgrades.level, playerGadgets.upgrade_level)
    ))
    .where(eq(playerGadgets.user_id, userId))
    .orderBy(asc(gadgets.gadget_id), asc(gadgetUpgrades.level));
};
