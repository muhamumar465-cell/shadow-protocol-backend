import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// Shared SQL checks for text and numeric columns.
const nonBlank = (c) => sql`length(trim(${c})) > 0`;
const nonNegative = (c) => sql`${c} >= 0`;

// Player accounts, balances, onboarding progress, and equipped items.
export const users = sqliteTable("users", {
  user_id: text("user_id").primaryKey().notNull(),
  username: text("username").notNull().unique(),
  password: text("password"),
  credits: integer("credits").notNull().default(0),
  xp: integer("xp").notNull().default(0),
  ability_points: integer("ability_points").notNull().default(0),
  hub_onboarding_step: integer("hub_onboarding_step").notNull().default(0),
  equipped_suit_id: integer("equipped_suit_id").references(() => suits.suit_id, { onDelete: "restrict" }),
  equipped_title_id: integer("equipped_title_id").references(() => achievements.achievement_id, { onDelete: "restrict" }),
}, (t) => [
  check("valid_username", nonBlank(t.username)),
  check("valid_user_credits", nonNegative(t.credits)),
  check("valid_user_xp", nonNegative(t.xp)),
  check("valid_ability_points", nonNegative(t.ability_points)),
]);

// Mission catalogue. Mission 0 is the tutorial.
export const missions = sqliteTable("missions", {
  mission_id: integer("mission_id").primaryKey().notNull(),
  title: text("title").notNull().unique(),
  description: text("description").notNull(),
  main_objective: text("main_objective").notNull(),
  optional_objective: text("optional_objective"),
  has_mini_boss: integer("has_mini_boss").notNull().default(0),
  base_reward_credits: integer("base_reward_credits").notNull(),
  replay_reward_credits: integer("replay_reward_credits").notNull().default(0),
  optional_reward_credits: integer("optional_reward_credits").notNull(),
  base_reward_xp: integer("base_reward_xp").notNull(),
  replay_reward_xp: integer("replay_reward_xp").notNull().default(0),
}, (t) => [
  check("valid_mission_id", sql`${t.mission_id} >= 0`),
  check("valid_mission_text", sql`${nonBlank(t.title)} AND ${nonBlank(t.description)} AND ${nonBlank(t.main_objective)}`),
  check("valid_mini_boss", sql`${t.has_mini_boss} IN (0, 1)`),
  // Replay rewards must be lower than first clear rewards.
  check("valid_mission_rewards", sql`
    ${t.base_reward_credits} > 0
    AND ${t.base_reward_xp} > 0
    AND ${t.replay_reward_credits} >= 0
    AND ${t.replay_reward_xp} >= 0
    AND ${t.replay_reward_credits} < ${t.base_reward_credits}
    AND ${t.replay_reward_xp} < ${t.base_reward_xp}
  `),
  // The tutorial has no optional objective or replay rewards. Campaign missions require an optional objective and bonus.
  check("valid_optional_objective", sql`
    (${t.mission_id} = 0
      AND ${t.optional_objective} IS NULL
      AND ${t.optional_reward_credits} = 0
      AND ${t.replay_reward_credits} = 0
      AND ${t.replay_reward_xp} = 0)
    OR (${t.mission_id} > 0
      AND ${t.optional_objective} IS NOT NULL
      AND length(trim(${t.optional_objective})) > 0
      AND ${t.optional_reward_credits} > 0)
  `),
]);

// Gadget catalogue. Players own gadgets through player_gadgets.
export const gadgets = sqliteTable("gadgets", {
  gadget_id: integer("gadget_id").primaryKey({ autoIncrement: true }).notNull(),
  gadget_code: text("gadget_code").notNull().unique(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  effect_code: text("effect_code").notNull(),
  unlock_at_mission_id: integer("unlock_at_mission_id").references(() => missions.mission_id, { onDelete: "restrict" }),
  price_credits: integer("price_credits").notNull(),
  base_max_charges: integer("base_max_charges").notNull(),
  cooldown_turns: integer("cooldown_turns").notNull().default(0),
  recharge_turns: integer("recharge_turns"),
}, (t) => [
  check("valid_gadget_text", sql`
    ${nonBlank(t.gadget_code)}
    AND ${nonBlank(t.name)}
    AND ${nonBlank(t.description)}
    AND ${nonBlank(t.effect_code)}
  `),
  check("valid_gadget_values", sql`
    ${t.base_max_charges} > 0
    AND ${t.cooldown_turns} >= 0
    AND (${t.recharge_turns} IS NULL
      OR ${t.recharge_turns} > 0)
  `),
  // The starter Tether Launcher is free and recharges. Other gadgets require mission access and credits.
  check("valid_gadget_type", sql`
    (${t.gadget_code} = 'tether_launcher'
      AND ${t.unlock_at_mission_id} IS NULL
      AND ${t.price_credits} = 0
      AND ${t.recharge_turns} IS NOT NULL)
    OR (${t.gadget_code} != 'tether_launcher'
      AND ${t.unlock_at_mission_id} IS NOT NULL
      AND ${t.price_credits} > 0)
  `),
]);

// One row per unlocked player mission. Stores permanent progress and the current attempt.
export const playerMissions = sqliteTable("player_missions", {
  user_id: text("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
  mission_id: integer("mission_id").notNull().references(() => missions.mission_id, { onDelete: "restrict" }),
  completion_count: integer("completion_count").notNull().default(0),
  attempt_status: text("attempt_status").notNull().default("available"),
  attempt_id: text("attempt_id").unique(),
  difficulty: text("difficulty"),
  checkpoint_number: integer("checkpoint_number").notNull().default(0),
  // Latest accepted state and the snapshot to restore after defeat or save and exit.
  active_state: text("active_state"),
  recovery_state: text("recovery_state"),
  optional_bonus_claimed: integer("optional_bonus_claimed").notNull().default(0),
}, (t) => [
  primaryKey({ columns: [t.user_id, t.mission_id] }),
  check("valid_completion_count", nonNegative(t.completion_count)),
  check("valid_attempt_status", sql`${t.attempt_status} IN ('available', 'active', 'paused')`),
  check("valid_checkpoint_number", sql`${t.checkpoint_number} IN (0, 1)`),
  check("valid_optional_bonus_flag", sql`${t.optional_bonus_claimed} IN (0, 1)`),
  // The optional bonus can only be recorded after a successful clear.
  check("bonus_requires_completion", sql`${t.optional_bonus_claimed} = 0 OR ${t.completion_count} > 0`),
  // Available rows have no live attempt. Active and paused rows need an ID and both JSON snapshots.
  check("valid_attempt_state", sql`
    (
        ${t.attempt_status} = 'available'
        AND ${t.attempt_id} IS NULL
        AND ${t.difficulty} IS NULL
        AND ${t.active_state} IS NULL
        AND ${t.recovery_state} IS NULL
        AND ${t.checkpoint_number} = 0
    )
    OR
    (
        ${t.attempt_status} IN ('active', 'paused')
        AND ${t.attempt_id} IS NOT NULL
        AND length(trim(${t.attempt_id})) > 0
        AND (
            (${t.mission_id} = 0 AND ${t.difficulty} IS NULL)
            OR (${t.mission_id} > 0 AND ${t.difficulty} IS NOT NULL AND ${t.difficulty} IN ('easy', 'normal', 'hard'))
        )
        AND (${t.mission_id} != 0 OR ${t.checkpoint_number} = 0)
        AND ${t.active_state} IS NOT NULL
        AND ${t.recovery_state} IS NOT NULL
        AND json_valid(${t.active_state})
        AND json_valid(${t.recovery_state})
    )
`),
  // Saving and exiting rewinds to the recovery snapshot, so both snapshots match while paused.
  check("valid_paused_state", sql`${t.attempt_status} != 'paused' OR ${t.active_state} = ${t.recovery_state}`),
  // Only active rows count toward this limit. Paused attempts can coexist.
  uniqueIndex("one_active_mission_per_user").on(t.user_id).where(sql`${t.attempt_status} = 'active'`),
]);

// One ownership row per player and gadget. Upgrade level 0 is the base gadget.
export const playerGadgets = sqliteTable("player_gadgets", {
  user_id: text("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
  gadget_id: integer("gadget_id").notNull().references(() => gadgets.gadget_id, { onDelete: "restrict" }),
  upgrade_level: integer("upgrade_level").notNull().default(0),
}, (t) => [
  primaryKey({ columns: [t.user_id, t.gadget_id] }),
  check("valid_upgrade_level", nonNegative(t.upgrade_level)),
]);

// One catalogue entry per gadget and upgrade level. Null overrides leave the current value in effect.
export const gadgetUpgrades = sqliteTable("gadget_upgrades", {
  gadget_id: integer("gadget_id").notNull().references(() => gadgets.gadget_id, { onDelete: "restrict" }),
  level: integer("level").notNull(),
  description: text("description").notNull(),
  price_credits: integer("price_credits").notNull(),
  effect_code: text("effect_code").notNull(),
  max_charges_override: integer("max_charges_override"),
  cooldown_turns_override: integer("cooldown_turns_override"),
  recharge_turns_override: integer("recharge_turns_override"),
}, (t) => [
  primaryKey({ columns: [t.gadget_id, t.level] }),
  check("valid_upgrade", sql`
    ${t.level} > 0
    AND ${t.price_credits} > 0
    AND ${nonBlank(t.description)}
    AND ${nonBlank(t.effect_code)}
  `),
  check("valid_upgrade_overrides", sql`
    (${t.max_charges_override} IS NULL
      OR ${t.max_charges_override} > 0)
    AND (${t.cooldown_turns_override} IS NULL
      OR ${t.cooldown_turns_override} >= 0)
    AND (${t.recharge_turns_override} IS NULL
      OR ${t.recharge_turns_override} > 0)
  `),
]);

// Ability catalogue with unlock costs, level requirements, and optional prerequisites.
export const abilities = sqliteTable("abilities", {
  ability_id: integer("ability_id").primaryKey().notNull(),
  ability_code: text("ability_code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  branch: text("branch").notNull(),
  type: text("type").notNull(),
  point_cost: integer("point_cost").notNull(),
  required_level: integer("required_level").notNull(),
  prerequisite_ability_id: integer("prerequisite_ability_id").references(() => abilities.ability_id, { onDelete: "restrict" }),
  effect_code: text("effect_code").notNull(),
}, (t) => [
  check("valid_ability_text", sql`
    ${nonBlank(t.ability_code)}
    AND ${nonBlank(t.name)}
    AND ${nonBlank(t.description)}
    AND ${nonBlank(t.effect_code)}
  `),
  check("valid_ability_branch", sql`${t.branch} IN ('combat', 'defence', 'utility')`),
  check("valid_ability_type", sql`${t.type} IN ('active', 'passive')`),
  check("valid_ability_requirements", sql`
    ${t.point_cost} > 0
    AND ${t.required_level} >= 1
    AND (${t.prerequisite_ability_id} IS NULL
      OR ${t.prerequisite_ability_id} != ${t.ability_id})
  `),
]);

// One row per ability unlocked by a player.
export const playerAbilities = sqliteTable("player_abilities", {
  user_id: text("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
  ability_id: integer("ability_id").notNull().references(() => abilities.ability_id, { onDelete: "restrict" }),
  unlocked_at: text("unlocked_at").notNull(),
}, (t) => [
  primaryKey({ columns: [t.user_id, t.ability_id] }),
]);

// Suit catalogue. The Original Suit is free and has no mission prerequisite.
export const suits = sqliteTable("suits", {
  suit_id: integer("suit_id").primaryKey().notNull(),
  suit_code: text("suit_code").notNull().unique(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  ability_name: text("ability_name").notNull(),
  ability_description: text("ability_description").notNull(),
  effect_code: text("effect_code").notNull(),
  price_credits: integer("price_credits").notNull(),
  unlock_at_mission_id: integer("unlock_at_mission_id").references(() => missions.mission_id, { onDelete: "restrict" }),
  ability_cooldown_turns: integer("ability_cooldown_turns").notNull(),
}, (t) => [
  check("valid_suit_text", sql`
    ${nonBlank(t.suit_code)}
    AND ${nonBlank(t.name)}
    AND ${nonBlank(t.description)}
    AND ${nonBlank(t.ability_name)}
    AND ${nonBlank(t.ability_description)}
    AND ${nonBlank(t.effect_code)}
  `),
  check("valid_suit_values", sql`
    ${t.ability_cooldown_turns} > 0
    AND ((${t.suit_code} = 'original_suit'
        AND ${t.price_credits} = 0
        AND ${t.unlock_at_mission_id} IS NULL)
    OR (${t.suit_code} != 'original_suit'
        AND ${t.price_credits} > 0
        AND ${t.unlock_at_mission_id} IS NOT NULL))
  `),
]);

// One ownership row per player and suit.
export const playerSuits = sqliteTable("player_suits", {
  user_id: text("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
  suit_id: integer("suit_id").notNull().references(() => suits.suit_id, { onDelete: "restrict" }),
  acquired_at: text("acquired_at").notNull(),
}, (t) => [
  primaryKey({ columns: [t.user_id, t.suit_id] }),
]);

// Achievement catalogue. Individual unlocks are stored in player_achievements.
export const achievements = sqliteTable("achievements", {
  achievement_id: integer("achievement_id").primaryKey().notNull(),
  achievement_code: text("achievement_code").notNull().unique(),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  trigger_code: text("trigger_code").notNull(),
}, (t) => [
  check("valid_achievement_text", sql`
    ${nonBlank(t.achievement_code)}
    AND ${nonBlank(t.name)}
    AND ${nonBlank(t.description)}
    AND ${nonBlank(t.category)}
    AND ${nonBlank(t.trigger_code)}
  `),
  check("valid_achievement_category", sql`${t.category} IN ('campaign', 'combat', 'equipment', 'progression', 'difficulty')`),
]);

// One row per achievement unlocked by a player.
export const playerAchievements = sqliteTable("player_achievements", {
  user_id: text("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
  achievement_id: integer("achievement_id").notNull().references(() => achievements.achievement_id, { onDelete: "restrict" }),
  unlocked_at: text("unlocked_at").notNull(),
}, (t) => [
  primaryKey({ columns: [t.user_id, t.achievement_id] }),
]);

// One result per successful attempt. Replays add results without replacing previous clears.
export const missionResults = sqliteTable("mission_results", {
  attempt_id: text("attempt_id").primaryKey().notNull(),
  user_id: text("user_id").notNull().references(() => users.user_id, { onDelete: "cascade" }),
  mission_id: integer("mission_id").notNull().references(() => missions.mission_id, { onDelete: "restrict" }),
  difficulty: text("difficulty"),
  completed_at: text("completed_at").notNull(),
  turns_taken: integer("turns_taken").notNull(),
  damage_received: integer("damage_received").notNull(),
  highest_combo: integer("highest_combo").notNull(),
  optional_objective_met: integer("optional_objective_met").notNull(),
  score: integer("score"),
  rank: text("rank"),
  credits_awarded: integer("credits_awarded").notNull(),
  xp_awarded: integer("xp_awarded").notNull(),
}, (t) => [
  // Tutorial results have no difficulty, score, or rank.
  check("valid_result_difficulty", sql`
    (${t.mission_id} = 0
      AND ${t.difficulty} IS NULL)
    OR (${t.mission_id} > 0
      AND ${t.difficulty} IS NOT NULL
      AND ${t.difficulty} IN ('easy', 'normal', 'hard'))
  `),
  check("valid_result_score", sql`
    (${t.mission_id} = 0
      AND ${t.score} IS NULL)
    OR (${t.mission_id} > 0
      AND ${t.score} IS NOT NULL
      AND ${t.score} BETWEEN 0 AND 100)
  `),
  // F is transient failure feedback; only successful results are persisted.
  check("valid_result_rank", sql`
    (${t.mission_id} = 0
      AND ${t.rank} IS NULL)
    OR (${t.mission_id} > 0
      AND ${t.rank} IS NOT NULL
      AND ((${t.rank} = 'S'
          AND ${t.score} BETWEEN 90 AND 100)
      OR (${t.rank} = 'A'
          AND ${t.score} BETWEEN 75 AND 89)
      OR (${t.rank} = 'B'
          AND ${t.score} BETWEEN 60 AND 74)
      OR (${t.rank} = 'C'
          AND ${t.score} BETWEEN 50 AND 59)))
  `),
  check("valid_result_values", sql`
    ${nonBlank(t.attempt_id)}
    AND ${nonBlank(t.completed_at)}
    AND ${t.turns_taken} >= 0
    AND ${t.damage_received} >= 0
    AND ${t.highest_combo} >= 0
    AND ${t.optional_objective_met} IN (0, 1)
    AND ${t.credits_awarded} >= 0
    AND ${t.xp_awarded} >= 0
  `),
  index("results_user_mission_date").on(t.user_id, t.mission_id, t.completed_at),
  index("results_leaderboard").on(t.mission_id, t.difficulty, t.score, t.turns_taken),
]);
