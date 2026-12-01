import { client, db } from "./connection.js";
import { gadgetSeedData, missionSeedData, playerGadgetSeedData, playerMissionSeedData, userSeedData } from "../data/data.js";
import { gadgets, missions, playerGadgets,playerMissions,users } from "./schema.js";

export const seedDatabase = async () => {
  await db.transaction(async (transaction) => {
    await transaction.insert(missions).values(missionSeedData);
    await transaction.insert(gadgets).values(gadgetSeedData);
    await transaction.insert(users).values(userSeedData);
    await transaction.insert(playerMissions).values(playerMissionSeedData);
    await transaction.insert(playerGadgets).values(playerGadgetSeedData);
  });
};

try {
  await seedDatabase();
  console.log("Database seeded successfully.");
} catch (error) {
  console.error("Database seeding failed:", error);
  process.exitCode = 1;
} finally {
  client.close();
}
