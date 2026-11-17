import { sql } from "drizzle-orm";
import {
  check,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable(
  "users",
  {
    user_id: integer("user_id").notNull().primaryKey({ autoIncrement: true }),
    username: text("username").notNull().unique(),
    credits: integer("credits").notNull().default(0),
  },
  (table) => [
    check("valid_user_credits", sql`${table.credits} >= 0`),
  ],
);

export const missions = sqliteTable(
  "missions",
  {
    mission_id: integer("mission_id").notNull().primaryKey({ autoIncrement: true }),
    title: text("title").notNull().unique(),
    description: text("description").notNull(),
    main_objective: text("main_objective").notNull(),
    optional_objective: text("optional_objective"),
    has_mini_boss: integer("has_mini_boss").notNull().default(0),
    base_reward_credits: integer("base_reward_credits").notNull(),
    replay_reward_credits: integer("replay_reward_credits").notNull().default(0),
    optional_reward_credits: integer("optional_reward_credits").notNull(),
  },
  (table) => [
    check("mission_id_range", sql`${table.mission_id} BETWEEN 0 AND 8`),
    check("valid_mini_boss", sql`${table.has_mini_boss} IN (0, 1)`),
    check("valid_base_reward", sql`${table.base_reward_credits} >= 0`),
    check("valid_replay_reward", sql`${table.replay_reward_credits} >= 0`),
    check("valid_optional_reward", sql`${table.optional_reward_credits} >= 0`),
  ],
);

export const gadgets = sqliteTable(
  "gadgets",
  {
    gadget_id: integer("gadget_id").notNull().primaryKey({ autoIncrement: true }),
    name: text("name").notNull().unique(),
    description: text("description").notNull(),
    effect_code: text("effect_code").notNull(),
    unlock_at_mission_id: integer("unlock_at_mission_id").references(() => missions.mission_id,{ onDelete: "restrict" },
    ),
    price_credits: integer("price_credits").notNull(),
    base_max_charges: integer("base_max_charges").notNull(),
    cooldown_turns: integer("cooldown_turns").notNull().default(0),
    recharge_turns: integer("recharge_turns"),
    upgrade_cost_credits: integer("upgrade_cost_credits"),
    upgrade_effect_code: text("upgrade_effect_code"),
  },
  (table) => [
    check("valid_gadget_price", sql`${table.price_credits} >= 0`),
    check("valid_base_charges", sql`${table.base_max_charges} > 0`),
    check("valid_cooldown", sql`${table.cooldown_turns} >= 0`),
    check("valid_recharge_turns",sql`${table.recharge_turns} IS NULL OR ${table.recharge_turns} > 0`,),
    check("valid_upgrade_cost",sql`${table.upgrade_cost_credits} IS NULL OR ${table.upgrade_cost_credits} > 0`,),
  ],
);

export const playerMissions = sqliteTable(
  "player_missions",
  {
    user_id: integer("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
    mission_id: integer("mission_id").notNull().references(() => missions.mission_id, { onDelete: "restrict" }),
    completion_count: integer("completion_count").notNull().default(0),
    attempt_status: text("attempt_status").notNull().default("available"),
    checkpoint_number: integer("checkpoint_number").notNull().default(0),
    active_state: text("active_state"),
    checkpoint_state: text("checkpoint_state"),
    optional_bonus_claimed: integer("optional_bonus_claimed").notNull().default(0),
    first_clear_choice_code: text("first_clear_choice_code"),
  },
  (table) => [
    primaryKey({
      columns: [table.user_id, table.mission_id],
    }),
    check("valid_completion_count",sql`${table.completion_count} >= 0`,),
    check("valid_attempt_status",sql`${table.attempt_status} IN ('available', 'active', 'paused')`,),
    check("valid_checkpoint_number",sql`${table.checkpoint_number} BETWEEN 0 AND 2`,),
    check("valid_optional_bonus_flag",sql`${table.optional_bonus_claimed} IN (0, 1)`,),
    uniqueIndex("one_ongoing_mission_per_user").on(table.user_id).where(sql`${table.attempt_status} IN ('active', 'paused')`),
  ],
);

export const playerGadgets = sqliteTable(
  "player_gadgets",
  {
    user_id: integer("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
    gadget_id: integer("gadget_id").notNull().references(() => gadgets.gadget_id, { onDelete: "restrict" }),
    upgrade_level: integer("upgrade_level").notNull().default(0),
  },
  (table) => [
    primaryKey({
      columns: [table.user_id, table.gadget_id],
    }),
    check("valid_upgrade_level",sql`${table.upgrade_level} IN (0, 1)`,),
  ],
);
