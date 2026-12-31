// Seeds catalogue rows and demo player data.
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { createDatabaseClient } from "./libsqlClient.js";
import { drizzle } from "drizzle-orm/libsql";
import {
  missionSeedData, gadgetSeedData, gadgetUpgradeSeedData,
  abilitySeedData, suitSeedData, achievementSeedData,
  userSeedData, playerMissionSeedData, playerGadgetSeedData,
  playerAbilitySeedData, playerSuitSeedData, playerAchievementSeedData,
  missionResultSeedData,
} from "../data/data.js";
import {
  missions, gadgets, gadgetUpgrades, abilities, suits, achievements,
  users, playerMissions, playerGadgets, playerAbilities,
  playerSuits, playerAchievements, missionResults,
} from "./schema.js";

import { createDatabaseClient } from "./libsqlClient.js";
import { drizzle } from "drizzle-orm/libsql";

const databaseUrl = process.env.DATABASE_URL ?? "file:local.db";

export const client = createDatabaseClient(databaseUrl);
export const db = drizzle({ client });
// Catalogue definitions update; existing player progress is never overwritten.
export const seedDatabase = async () => {
  await db.transaction(async (tx) => {
    // IDs link to existing ownership. Refuse to seed over a different gadget order.
    const existingGadgets = await tx.select({ id: gadgets.gadget_id, code: gadgets.gadget_code }).from(gadgets);
    for (const existing of existingGadgets) {
      const seed = gadgetSeedData.find((gadget) =>
        gadget.gadget_id === existing.id || gadget.gadget_code === existing.code
      );
      if (!seed || (seed.gadget_id === existing.id && seed.gadget_code === existing.code)) continue;

      throw new Error("Gadget IDs do not match the seed catalogue. Migrate gadget order before seeding.");
    }

    for (const row of missionSeedData) {
      await tx.insert(missions).values(row).onConflictDoUpdate({
        target: missions.mission_id,
        set: { ...row, mission_id: undefined },
      });
    }
    for (const row of gadgetSeedData) {
      await tx.insert(gadgets).values(row).onConflictDoUpdate({
        target: gadgets.gadget_id,
        set: { ...row, gadget_id: undefined },
      });
    }
    for (const row of gadgetUpgradeSeedData) {
      await tx.insert(gadgetUpgrades).values(row).onConflictDoUpdate({
        target: [gadgetUpgrades.gadget_id, gadgetUpgrades.level],
        set: { ...row, gadget_id: undefined, level: undefined },
      });
    }
    for (const row of abilitySeedData) {
      await tx.insert(abilities).values(row).onConflictDoUpdate({
        target: abilities.ability_id,
        set: { ...row, ability_id: undefined },
      });
    }
    for (const row of suitSeedData) {
      await tx.insert(suits).values(row).onConflictDoUpdate({
        target: suits.suit_id,
        set: { ...row, suit_id: undefined },
      });
    }
    for (const row of achievementSeedData) {
      await tx.insert(achievements).values(row).onConflictDoUpdate({
        target: achievements.achievement_id,
        set: { ...row, achievement_id: undefined },
      });
    }
    for (const row of userSeedData) {
      await tx.insert(users).values(row).onConflictDoNothing();
    }
    for (const row of playerGadgetSeedData) {
      await tx.insert(playerGadgets).values(row).onConflictDoNothing();
    }
    for (const row of playerSuitSeedData) {
      await tx.insert(playerSuits).values(row).onConflictDoNothing();
    }
    for (const row of playerAbilitySeedData) {
      await tx.insert(playerAbilities).values(row).onConflictDoNothing();
    }
    for (const row of playerAchievementSeedData) {
      await tx.insert(playerAchievements).values(row).onConflictDoNothing();
    }
    for (const row of playerMissionSeedData) {
      await tx.insert(playerMissions).values(row).onConflictDoNothing();
    }
    for (const row of missionResultSeedData) {
      await tx.insert(missionResults).values(row).onConflictDoNothing();
    }
  });
};

try {
  await seedDatabase();
  console.log("Catalogue and demo players seeded successfully.");
} catch (error) {
  console.error("Database seeding failed:", error);
  process.exitCode = 1;
} finally {
  client.close();
}
