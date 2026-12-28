import { databaseUrl } from "../config/index.js";
import { createDatabaseClient } from "./libsqlClient.js";
import { drizzle } from "drizzle-orm/libsql";

export const client = createDatabaseClient(databaseUrl);
export const db = drizzle({ client });
