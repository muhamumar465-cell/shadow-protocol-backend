import { and, asc, eq, lte } from "drizzle-orm";
import { abilities, gadgets, gadgetUpgrades, playerAbilities, playerGadgets, playerSuits, suits, users } from "../db/schema.js";

// Read the loadout within the same transaction that starts the attempt.
export const getMissionLoadout = async (tx, userId) => {
  const [suit] = await tx.select({ suit: suits }).from(users)
    .innerJoin(playerSuits, and(eq(playerSuits.user_id, users.user_id), eq(playerSuits.suit_id, users.equipped_suit_id)))
    .innerJoin(suits, eq(suits.suit_id, playerSuits.suit_id))
    .where(eq(users.user_id, userId)).limit(1);

  if (!suit) return null;

  const ownedGadgets = await tx.select({
    gadget: gadgets,
    upgradeLevel: playerGadgets.upgrade_level
  }).from(playerGadgets)
    .innerJoin(gadgets, eq(gadgets.gadget_id, playerGadgets.gadget_id))
    .where(eq(playerGadgets.user_id, userId));

  const upgrades = await tx.select({ upgrade: gadgetUpgrades }).from(playerGadgets)
    .innerJoin(gadgetUpgrades, and(
      eq(gadgetUpgrades.gadget_id, playerGadgets.gadget_id),
      lte(gadgetUpgrades.level, playerGadgets.upgrade_level)
    ))
    .where(eq(playerGadgets.user_id, userId))
    .orderBy(asc(gadgetUpgrades.level));

  const ownedAbilities = await tx.select({ ability: abilities }).from(playerAbilities)
    .innerJoin(abilities, eq(abilities.ability_id, playerAbilities.ability_id))
    .where(eq(playerAbilities.user_id, userId));

  return {
    suit: suit.suit,
    gadgets: ownedGadgets.map((owned) => ({
      ...owned,
      upgrades: upgrades.map((row) => row.upgrade)
        .filter((upgrade) => upgrade.gadget_id === owned.gadget.gadget_id)
    })),
    abilities: ownedAbilities.map((row) => row.ability)
  };
};
