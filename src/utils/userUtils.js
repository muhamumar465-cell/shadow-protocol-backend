import { eq } from "drizzle-orm";
import { users } from "../db/schema.js";

export const userExists = async (database, userId) => {
  const rows = await database.select({ user_id: users.user_id })
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  return rows.length > 0;
};
