import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

// Local settings are optional. Environment variables supplied by the shell still take priority.
const envFile = new URL("../../.env", import.meta.url);
if (existsSync(envFile)) loadEnvFile(envFile);

export const port = process.env.PORT || 3000;
export const databaseUrl = process.env.DATABASE_URL ?? "file:local.db";
