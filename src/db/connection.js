import { createDatabaseClient } from "./libsqlClient.js";
import { drizzle } from "drizzle-orm/libsql";

export const client = createDatabaseClient("file:local.db");
export const db = drizzle({ client });
