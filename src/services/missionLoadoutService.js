import { and, asc, eq, lte } from "drizzle-orm";
import { abilities, gadgets, gadgetUpgrades, playerAbilities, playerGadgets, playerSuits, suits, users } from "../db/schema.js";

// Read the loadout within the same transaction that starts the attempt.
export const getMissionLoadout = async (tx, userId) => {
  const [suit] = await tx.select({ suit: suits }).from(users)
    .innerJoin(playerSuits, and(eq(playerSuits.user_id, users.user_id), eq(playerSuits.suit_id, users.equipped_suit_id)))
    .innerJoin(suits, eq(suits.suit_id, playerSuits.suit_id))
    .where(eq(users.user_id, userId)).limit(1);

  if (!suit) return null;

  const ownedAbilities = await tx.select({ ability: abilities }).from(playerAbilities)
    .innerJoin(abilities, eq(abilities.ability_id, playerAbilities.ability_id))
    .where(eq(playerAbilities.user_id, userId));
  const unlockedAbilities = ownedAbilities.map(row => row.ability);
  const hasCapacityBonus = unlockedAbilities.some(ability => ability.effect_code === "special_gadget_capacity_plus_1");
  const hasCooldownBonus = unlockedAbilities.some(ability => ability.effect_code === "special_cooldown_minus_1");

  // A left join keeps level-zero gadgets, which have no purchased upgrade rows.
  const gadgetRows = await tx.select({
    gadget: gadgets,
    upgradeLevel: playerGadgets.upgrade_level,
    upgrade: gadgetUpgrades
  }).from(playerGadgets)
    .innerJoin(gadgets, eq(gadgets.gadget_id, playerGadgets.gadget_id))
    .leftJoin(gadgetUpgrades, and(
      eq(gadgetUpgrades.gadget_id, playerGadgets.gadget_id),
      lte(gadgetUpgrades.level, playerGadgets.upgrade_level)
    ))
    .where(eq(playerGadgets.user_id, userId))
    .orderBy(asc(gadgets.gadget_id), asc(gadgetUpgrades.level));

  // Join rows repeat the gadget for each upgrade. Fold them into one effective gadget.
  const ownedGadgets = new Map();
  for (const { gadget, upgradeLevel, upgrade } of gadgetRows) {
    let effective = ownedGadgets.get(gadget.gadget_id);
    if (!effective) {
      effective = {
        code: gadget.gadget_code,
        upgradeLevel,
        maxCharges: gadget.base_max_charges,
        cooldownTurns: gadget.cooldown_turns,
        rechargeTurns: gadget.recharge_turns,
        effectCodes: [gadget.effect_code]
      };
      ownedGadgets.set(gadget.gadget_id, effective);
    }

    if (upgrade) {
      effective.maxCharges = upgrade.max_charges_override ?? effective.maxCharges;
      effective.cooldownTurns = upgrade.cooldown_turns_override ?? effective.cooldownTurns;
      effective.rechargeTurns = upgrade.recharge_turns_override ?? effective.rechargeTurns;
      effective.effectCodes.push(upgrade.effect_code);
    }
  }

  for (const gadget of ownedGadgets.values()) {
    if (gadget.code === "tether_launcher") continue;
    if (hasCapacityBonus) gadget.maxCharges += 1;
    if (hasCooldownBonus) gadget.cooldownTurns = Math.max(1, gadget.cooldownTurns - 1);
  }

  return {
    suit: suit.suit,
    gadgets: [...ownedGadgets.values()],
    abilities: unlockedAbilities
  };
};
