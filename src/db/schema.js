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
    user_id: text("user_id").notNull().primaryKey(),
    username: text("username").notNull().unique(),
    credits: integer("credits").notNull().default(0),
  },
  (table) => [
    check("valid_username", sql`length(trim(${table.username})) > 0`),
    check("valid_user_credits", sql`${table.credits} >= 0`),
  ],
);

export const missions = sqliteTable(
  "missions",
  {
    mission_id: integer("mission_id").notNull().primaryKey(),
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
    check("valid_base_reward", sql`${table.base_reward_credits} > 0`),
    check(
      "valid_replay_reward",
      sql`${table.replay_reward_credits} >= 0 AND ${table.replay_reward_credits} < ${table.base_reward_credits}`,
    ),
    check("valid_optional_reward", sql`${table.optional_reward_credits} >= 0`),
    check(
      "valid_optional_objective",
      sql`(${table.mission_id} = 0 AND ${table.optional_objective} IS NULL AND ${table.optional_reward_credits} = 0) OR (${table.mission_id} BETWEEN 1 AND 8 AND ${table.optional_objective} IS NOT NULL AND length(trim(${table.optional_objective})) > 0 AND ${table.optional_reward_credits} > 0)`,
    ),
  ],
);

export const gadgets = sqliteTable(
  "gadgets",
  {
    gadget_id: integer("gadget_id").notNull().primaryKey({ autoIncrement: true }),
    name: text("name").notNull().unique(),
    description: text("description").notNull(),
    gadget_code: text("gadget_code").notNull().unique(),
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
    check(
      "valid_gadget_code",
      sql`length(trim(${table.gadget_code})) > 0`,
    ),
    check("valid_gadget_price", sql`${table.price_credits} >= 0`),
    check("valid_base_charges", sql`${table.base_max_charges} > 0`),
    check("valid_cooldown", sql`${table.cooldown_turns} >= 0`),
    check("valid_recharge_turns",sql`${table.recharge_turns} IS NULL OR ${table.recharge_turns} > 0`,),
    check(
      "valid_upgrade_fields",
      sql`(${table.upgrade_cost_credits} IS NULL AND ${table.upgrade_effect_code} IS NULL) OR (${table.upgrade_cost_credits} IS NOT NULL AND ${table.upgrade_cost_credits} > 0 AND ${table.upgrade_effect_code} IS NOT NULL AND length(trim(${table.upgrade_effect_code})) > 0)`,
    ),
    check(
      "valid_gadget_type",
      sql`(${table.gadget_code} = 'tether_launcher' AND ${table.unlock_at_mission_id} IS NULL AND ${table.price_credits} = 0 AND ${table.recharge_turns} IS NOT NULL AND ${table.recharge_turns} > 0 AND ${table.upgrade_cost_credits} IS NULL AND ${table.upgrade_effect_code} IS NULL) OR (${table.gadget_code} != 'tether_launcher' AND ${table.unlock_at_mission_id} IS NOT NULL AND ${table.price_credits} > 0 AND ${table.upgrade_cost_credits} IS NOT NULL AND ${table.upgrade_cost_credits} > 0 AND ${table.upgrade_effect_code} IS NOT NULL AND length(trim(${table.upgrade_effect_code})) > 0 AND (${table.recharge_turns} IS NULL OR ${table.recharge_turns} > 0))`,
    ),
  ],
);

export const playerMissions = sqliteTable(
  "player_missions",
  {
    user_id: text("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
    mission_id: integer("mission_id").notNull().references(() => missions.mission_id, { onDelete: "restrict" }),
    completion_count: integer("completion_count").notNull().default(0),
    attempt_status: text("attempt_status").notNull().default("available"),
    checkpoint_number: integer("checkpoint_number").notNull().default(0),
    active_state: text("active_state"),
    recovery_state: text("recovery_state"),
    optional_bonus_claimed: integer("optional_bonus_claimed").notNull().default(0),
  },
  (table) => [
    primaryKey({
      columns: [table.user_id, table.mission_id],
    }),
    check("valid_completion_count",sql`${table.completion_count} >= 0`,),
    check("valid_attempt_status",sql`${table.attempt_status} IN ('available', 'active', 'paused')`,),
    check("valid_checkpoint_number",sql`${table.checkpoint_number} IN (0, 1)`,),
    check("valid_optional_bonus_flag",sql`${table.optional_bonus_claimed} IN (0, 1)`,),
    check(
      "valid_attempt_state",
      sql`(${table.attempt_status} = 'available' AND ${table.active_state} IS NULL AND ${table.recovery_state} IS NULL AND ${table.checkpoint_number} = 0) OR (${table.attempt_status} IN ('active', 'paused') AND ${table.active_state} IS NOT NULL AND ${table.recovery_state} IS NOT NULL AND json_valid(${table.active_state}) AND json_valid(${table.recovery_state}))`,
    ),
    check(
      "valid_paused_state",
      sql`${table.attempt_status} != 'paused' OR ${table.active_state} = ${table.recovery_state}`,
    ),
    check(
      "bonus_requires_completion",
      sql`${table.optional_bonus_claimed} = 0 OR ${table.completion_count} > 0`,
    ),
    uniqueIndex("one_ongoing_mission_per_user").on(table.user_id).where(sql`${table.attempt_status} IN ('active', 'paused')`),
  ],
);

export const playerGadgets = sqliteTable(
  "player_gadgets",
  {
    user_id: text("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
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
