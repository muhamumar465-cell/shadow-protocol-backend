// Creates the shared Drizzle database connection.
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { createDatabaseClient } from "./libsqlClient.js";
import { drizzle } from "drizzle-orm/libsql";

const envFile = new URL("../../.env", import.meta.url);
if (existsSync(envFile)) loadEnvFile(envFile);
const databaseUrl = process.env.DATABASE_URL ?? "file:local.db";

export const client = createDatabaseClient(databaseUrl);
export const db = drizzle({ client });
