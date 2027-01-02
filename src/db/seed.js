// Seeds catalogue rows and demo player data.
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { createDatabaseClient } from "./libsqlClient.js";
import { inArray, or } from "drizzle-orm";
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

const envFile = new URL("../../.env", import.meta.url);
if (existsSync(envFile)) loadEnvFile(envFile);
const databaseUrl = process.env.SEED_DATABASE_URL ?? process.env.DATABASE_URL ?? "file:local.db";
const client = createDatabaseClient(databaseUrl);
const db = drizzle({ client });

// Add demo players that are missing. Keep the progress of existing players.
const seedDemoPlayers = async (tx) => {
  const existing = await tx.select({ user_id: users.user_id, username: users.username })
    .from(users).where(or(
      inArray(users.user_id, userSeedData.map(row => row.user_id)),
      inArray(users.username, userSeedData.map(row => row.username))
    ));
  const newUsers = userSeedData.filter(demoPlayer => {
    const match = existing.find(row => row.user_id === demoPlayer.user_id || row.username === demoPlayer.username);
    if (!match) return true;
    if (match.user_id !== demoPlayer.user_id || match.username !== demoPlayer.username) {
      throw new Error(`Demo player ID or username conflict: ${demoPlayer.user_id} / ${demoPlayer.username}.`);
    }
    return false;
  });
  if (newUsers.length === 0) return;

  // Insert ownership and progress rows only for accounts being added in this run.
  const newUserIds = newUsers.map(user => user.user_id);
  const gadgetsToInsert = playerGadgetSeedData.filter(row => newUserIds.includes(row.user_id));
  const suitsToInsert = playerSuitSeedData.filter(row => newUserIds.includes(row.user_id));
  const missionsToInsert = playerMissionSeedData
    .filter(row => newUserIds.includes(row.user_id))
    .map(row => ({
      ...row,
      // SQLite stores saved states as JSON text. Missions without an attempt keep SQL NULL.
      active_state: row.active_state === null ? null : JSON.stringify(row.active_state),
      recovery_state: row.recovery_state === null ? null : JSON.stringify(row.recovery_state),
    }));
  const abilitiesToInsert = playerAbilitySeedData.filter(row => newUserIds.includes(row.user_id));
  const achievementsToInsert = playerAchievementSeedData.filter(row => newUserIds.includes(row.user_id));
  const resultsToInsert = missionResultSeedData.filter(row => newUserIds.includes(row.user_id));

  await tx.insert(users).values(newUsers);
  await tx.insert(playerGadgets).values(gadgetsToInsert);
  await tx.insert(playerSuits).values(suitsToInsert);
  await tx.insert(playerMissions).values(missionsToInsert);

  // Some new players have no abilities, achievements or past results.
  if (abilitiesToInsert.length > 0) await tx.insert(playerAbilities).values(abilitiesToInsert);
  if (achievementsToInsert.length > 0) await tx.insert(playerAchievements).values(achievementsToInsert);
  if (resultsToInsert.length > 0) await tx.insert(missionResults).values(resultsToInsert);
};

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

    // Update catalogue details by ID while keeping the IDs used by player records.
    for (const { mission_id, ...details } of missionSeedData) {
      await tx.insert(missions).values({ mission_id, ...details }).onConflictDoUpdate({
        target: missions.mission_id,
        set: details,
      });
    }
    for (const { gadget_id, ...details } of gadgetSeedData) {
      await tx.insert(gadgets).values({ gadget_id, ...details }).onConflictDoUpdate({
        target: gadgets.gadget_id,
        set: details,
      });
    }
    for (const { gadget_id, level, ...details } of gadgetUpgradeSeedData) {
      await tx.insert(gadgetUpgrades).values({ gadget_id, level, ...details }).onConflictDoUpdate({
        target: [gadgetUpgrades.gadget_id, gadgetUpgrades.level],
        set: details,
      });
    }
    for (const { ability_id, ...details } of abilitySeedData) {
      await tx.insert(abilities).values({ ability_id, ...details }).onConflictDoUpdate({
        target: abilities.ability_id,
        set: details,
      });
    }
    for (const { suit_id, ...details } of suitSeedData) {
      await tx.insert(suits).values({ suit_id, ...details }).onConflictDoUpdate({
        target: suits.suit_id,
        set: details,
      });
    }
    for (const { achievement_id, ...details } of achievementSeedData) {
      await tx.insert(achievements).values({ achievement_id, ...details }).onConflictDoUpdate({
        target: achievements.achievement_id,
        set: details,
      });
    }
    await seedDemoPlayers(tx);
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
