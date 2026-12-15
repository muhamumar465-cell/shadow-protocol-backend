import { and, eq, gte, sql } from "drizzle-orm";
import { users } from "../db/schema.js";

export const debitCredits = async (tx, userId, cost) => {
  const updated = await tx.update(users)
    .set({ credits: sql`${users.credits} - ${cost}` })
    .where(and(eq(users.user_id, userId), gte(users.credits, cost)))
    .returning({ credits: users.credits });

  if (updated.length === 0) {
    return null;
  }

  return updated[0].credits;
};
