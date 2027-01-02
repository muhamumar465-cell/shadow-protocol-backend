// Defines the seeded mission, equipment, ability, achievement, and balance catalogue.
import nightfallReplay from "./nightfallReplayState.json" with { type: "json" };

// Mission catalogue and reward amounts.
export const missionSeedData = [
  {
    mission_id: 0, title: "Tutorial",
    description: "Placeholder tutorial description.",
    main_objective: "Complete the tutorial.",
    optional_objective: null,
    has_mini_boss: 0, base_reward_credits: 100, replay_reward_credits: 0, optional_reward_credits: 0,
    base_reward_xp: 100, replay_reward_xp: 0,
  },
  {
    mission_id: 1, title: "A City on Edge",
    description: "Placeholder description for Mission 1.",
    main_objective: "Complete the main objective for Mission 1.",
    optional_objective: "Complete the optional objective for Mission 1.",
    has_mini_boss: 0, base_reward_credits: 200, replay_reward_credits: 50, optional_reward_credits: 50,
    base_reward_xp: 200, replay_reward_xp: 50,
  },
  {
    mission_id: 2, title: "Ghost Signals",
    description: "Placeholder description for Mission 2.",
    main_objective: "Complete the main objective for Mission 2.",
    optional_objective: "Complete the optional objective for Mission 2.",
    has_mini_boss: 0, base_reward_credits: 300, replay_reward_credits: 75, optional_reward_credits: 75,
    base_reward_xp: 300, replay_reward_xp: 75,
  },
  {
    mission_id: 3, title: "The Enforcer",
    description: "Placeholder description for Mission 3.",
    main_objective: "Complete the main objective for Mission 3.",
    optional_objective: "Complete the optional objective for Mission 3.",
    has_mini_boss: 1, base_reward_credits: 400, replay_reward_credits: 100, optional_reward_credits: 100,
    base_reward_xp: 400, replay_reward_xp: 100,
  },
  {
    mission_id: 4, title: "Blackout",
    description: "Placeholder description for Mission 4.",
    main_objective: "Complete the main objective for Mission 4.",
    optional_objective: "Complete the optional objective for Mission 4.",
    has_mini_boss: 0, base_reward_credits: 500, replay_reward_credits: 125, optional_reward_credits: 125,
    base_reward_xp: 500, replay_reward_xp: 125,
  },
  {
    mission_id: 5, title: "Breaking Point",
    description: "Placeholder description for Mission 5.",
    main_objective: "Complete the main objective for Mission 5.",
    optional_objective: "Complete the optional objective for Mission 5.",
    has_mini_boss: 0, base_reward_credits: 600, replay_reward_credits: 150, optional_reward_credits: 150,
    base_reward_xp: 600, replay_reward_xp: 150,
  },
  {
    mission_id: 6, title: "Project Dominion",
    description: "Placeholder description for Mission 6.",
    main_objective: "Complete the main objective for Mission 6.",
    optional_objective: "Complete the optional objective for Mission 6.",
    has_mini_boss: 1, base_reward_credits: 700, replay_reward_credits: 175, optional_reward_credits: 175,
    base_reward_xp: 700, replay_reward_xp: 175,
  },
  {
    mission_id: 7, title: "Point of No Return",
    description: "Placeholder description for Mission 7.",
    main_objective: "Complete the main objective for Mission 7.",
    optional_objective: "Complete the optional objective for Mission 7.",
    has_mini_boss: 0, base_reward_credits: 800, replay_reward_credits: 200, optional_reward_credits: 200,
    base_reward_xp: 800, replay_reward_xp: 200,
  },
  {
    mission_id: 8, title: "Shadow Protocol",
    description: "Placeholder description for Mission 8.",
    main_objective: "Complete the main objective for Mission 8.",
    optional_objective: "Complete the optional objective for Mission 8.",
    has_mini_boss: 1, base_reward_credits: 900, replay_reward_credits: 225, optional_reward_credits: 225,
    base_reward_xp: 900, replay_reward_xp: 225,
  },
];

// Gadget IDs follow unlock order. The starter launcher has no mission requirement.
export const gadgetSeedData = [
  { gadget_id: 1, gadget_code: "tether_launcher", name: "Tether Launcher", description: "Fires regenerating tether projectiles to damage enemies.", effect_code: "tether_damage_10", unlock_at_mission_id: null, price_credits: 0, base_max_charges: 5, cooldown_turns: 0, recharge_turns: 3 },
  { gadget_id: 2, gadget_code: "anchor_shot", name: "Anchor Shot", description: "Launches a powerful projectile that deals significant damage and interrupts suitable enemy attacks.", effect_code: "anchor_damage_30_interrupt", unlock_at_mission_id: 1, price_credits: 100, base_max_charges: 3, cooldown_turns: 3, recharge_turns: null },
  { gadget_id: 3, gadget_code: "arc_net", name: "Arc Net", description: "Releases an electrified net that disrupts electronics and temporarily disables susceptible enemies.", effect_code: "disrupt_1", unlock_at_mission_id: 2, price_credits: 200, base_max_charges: 3, cooldown_turns: 4, recharge_turns: null },
  { gadget_id: 4, gadget_code: "pulse_breaker", name: "Pulse Breaker", description: "Emits a concentrated kinetic pulse that breaks enemy guards and exposes vulnerable targets to follow-up attacks.", effect_code: "pulse_damage_20_guard_break", unlock_at_mission_id: 3, price_credits: 300, base_max_charges: 2, cooldown_turns: 4, recharge_turns: null },
  { gadget_id: 5, gadget_code: "snare_charge", name: "Snare Charge", description: "Deploys a device that restrains multiple enemies simultaneously.", effect_code: "group_restrain_1", unlock_at_mission_id: 4, price_credits: 400, base_max_charges: 2, cooldown_turns: 5, recharge_turns: null },
  { gadget_id: 6, gadget_code: "mirage_decoy", name: "Mirage Decoy", description: "Projects a holographic duplicate of Strider to distract enemies and redirect incoming attacks.", effect_code: "redirect_next_attack", unlock_at_mission_id: 5, price_credits: 500, base_max_charges: 2, cooldown_turns: 4, recharge_turns: null },
];

// An upgrade override replaces the previous value. Null keeps the previous value.
export const gadgetUpgradeSeedData = [
  {
    gadget_id: 1, level: 1, price_credits: 50,
    description: "Increases maximum ammunition capacity by 2.",
    effect_code: "tether_capacity_7",
    max_charges_override: 7, cooldown_turns_override: null, recharge_turns_override: null,
  },
  {
    gadget_id: 1, level: 2, price_credits: 100,
    description: "Reduces ammunition regeneration interval to 2 turns.",
    effect_code: "tether_recharge_2",
    max_charges_override: 7, cooldown_turns_override: null, recharge_turns_override: 2,
  },
  {
    gadget_id: 1, level: 3, price_credits: 200,
    description: "Increases projectile damage by 5.",
    effect_code: "tether_damage_plus_5",
    max_charges_override: 7, cooldown_turns_override: null, recharge_turns_override: 2,
  },
  {
    gadget_id: 2, level: 1, price_credits: 100,
    description: "Increases impact damage by 10.",
    effect_code: "anchor_damage_plus_10",
    max_charges_override: null, cooldown_turns_override: null, recharge_turns_override: null,
  },
  {
    gadget_id: 2, level: 2, price_credits: 150,
    description: "Reduces activation cooldown by 1 turn.",
    effect_code: "anchor_cooldown_minus_1",
    max_charges_override: null, cooldown_turns_override: 2, recharge_turns_override: null,
  },
  {
    gadget_id: 2, level: 3, price_credits: 250,
    description: "Improves interruption effectiveness against eligible resistant enemies.",
    effect_code: "anchor_resistant_interrupt",
    max_charges_override: null, cooldown_turns_override: 2, recharge_turns_override: null,
  },
  {
    gadget_id: 3, level: 1, price_credits: 100,
    description: "Extends disruption duration by 1 turn.",
    effect_code: "arc_disruption_plus_1",
    max_charges_override: null, cooldown_turns_override: null, recharge_turns_override: null,
  },
  {
    gadget_id: 3, level: 2, price_credits: 200,
    description: "Increases maximum charges by 1.",
    effect_code: "arc_capacity_4",
    max_charges_override: 4, cooldown_turns_override: null, recharge_turns_override: null,
  },
  {
    gadget_id: 3, level: 3, price_credits: 300,
    description: "Reduces activation cooldown by 1 turn.",
    effect_code: "arc_cooldown_3",
    max_charges_override: 4, cooldown_turns_override: 3, recharge_turns_override: null,
  },
  {
    gadget_id: 4, level: 1, price_credits: 150,
    description: "Extends guard vulnerability by 1 turn.",
    effect_code: "pulse_vulnerability_plus_1",
    max_charges_override: null, cooldown_turns_override: null, recharge_turns_override: null,
  },
  {
    gadget_id: 4, level: 2, price_credits: 250,
    description: "Reduces activation cooldown by 1 turn.",
    effect_code: "pulse_cooldown_3",
    max_charges_override: null, cooldown_turns_override: 3, recharge_turns_override: null,
  },
  {
    gadget_id: 4, level: 3, price_credits: 350,
    description: "Increases kinetic damage by 10.",
    effect_code: "pulse_damage_plus_10",
    max_charges_override: null, cooldown_turns_override: 3, recharge_turns_override: null,
  },
  {
    gadget_id: 5, level: 1, price_credits: 200,
    description: "Extends restraint duration by 1 turn.",
    effect_code: "snare_restrain_plus_1",
    max_charges_override: null, cooldown_turns_override: null, recharge_turns_override: null,
  },
  {
    gadget_id: 5, level: 2, price_credits: 300,
    description: "Increases maximum charges by 1.",
    effect_code: "snare_capacity_3",
    max_charges_override: 3, cooldown_turns_override: null, recharge_turns_override: null,
  },
  {
    gadget_id: 5, level: 3, price_credits: 400,
    description: "Reduces activation cooldown by 1 turn.",
    effect_code: "snare_cooldown_4",
    max_charges_override: 3, cooldown_turns_override: 4, recharge_turns_override: null,
  },
  {
    gadget_id: 6, level: 1, price_credits: 250,
    description: "Extends distraction duration by 1 turn.",
    effect_code: "mirage_distraction_plus_1",
    max_charges_override: null, cooldown_turns_override: null, recharge_turns_override: null,
  },
  {
    gadget_id: 6, level: 2, price_credits: 350,
    description: "Reduces activation cooldown by 1 turn.",
    effect_code: "mirage_cooldown_3",
    max_charges_override: null, cooldown_turns_override: 3, recharge_turns_override: null,
  },
  {
    gadget_id: 6, level: 3, price_credits: 450,
    description: "Increases maximum charges by 1.",
    effect_code: "mirage_capacity_3",
    max_charges_override: 3, cooldown_turns_override: 3, recharge_turns_override: null,
  },
];

// Each ability branch lists tiers 1 to 4 in prerequisite order.
export const abilitySeedData = [
  {
    ability_id: 1, ability_code: "swing_kick", name: "Swing Kick", branch: "combat", type: "active",
    description: "Performs a powerful swinging kick that deals 25 damage.",
    effect_code: "swing_kick_25",
    prerequisite_ability_id: null, required_level: 2, point_cost: 1,
  },
  {
    ability_id: 2, ability_code: "power_strike", name: "Power Strike", branch: "combat", type: "active",
    description: "Delivers a concentrated attack that deals 40 damage.",
    effect_code: "power_strike_40",
    prerequisite_ability_id: 1, required_level: 4, point_cost: 1,
  },
  {
    ability_id: 3, ability_code: "damage_boost", name: "Damage Boost", branch: "combat", type: "passive",
    description: "Permanently increases base attack damage by 20%.",
    effect_code: "attack_plus_20_percent",
    prerequisite_ability_id: 2, required_level: 6, point_cost: 2,
  },
  {
    ability_id: 4, ability_code: "combo_boost", name: "Combo Boost", branch: "combat", type: "passive",
    description: "Doubles combo generation from eligible successful actions.",
    effect_code: "combo_generation_double",
    prerequisite_ability_id: 3, required_level: 8, point_cost: 2,
  },
  {
    ability_id: 5, ability_code: "perfect_dodge", name: "Perfect Dodge", branch: "defence", type: "active",
    description: "Evades a suitable incoming attack and generates 15 focus.",
    effect_code: "perfect_dodge_focus_15",
    prerequisite_ability_id: null, required_level: 2, point_cost: 1,
  },
  {
    ability_id: 6, ability_code: "counterattack", name: "Counterattack", branch: "defence", type: "active",
    description: "Retaliates following a successful dodge, dealing 25 damage.",
    effect_code: "counterattack_25",
    prerequisite_ability_id: 5, required_level: 4, point_cost: 1,
  },
  {
    ability_id: 7, ability_code: "health_boost", name: "Health Boost", branch: "defence", type: "passive",
    description: "Permanently increases maximum health by 25 HP.",
    effect_code: "health_plus_25",
    prerequisite_ability_id: 6, required_level: 6, point_cost: 2,
  },
  {
    ability_id: 8, ability_code: "damage_resistance", name: "Damage Resistance", branch: "defence", type: "passive",
    description: "Permanently reduces incoming damage by 15%.",
    effect_code: "resistance_plus_15_percent",
    prerequisite_ability_id: 7, required_level: 8, point_cost: 2,
  },
  {
    ability_id: 9, ability_code: "focus_boost", name: "Focus Boost", branch: "utility", type: "passive",
    description: "Increases focus generation by 25%.",
    effect_code: "focus_generation_plus_25_percent",
    prerequisite_ability_id: null, required_level: 2, point_cost: 1,
  },
  {
    ability_id: 10, ability_code: "quick_recovery", name: "Quick Recovery", branch: "utility", type: "passive",
    description: "Restores 15 HP between encounters.",
    effect_code: "heal_between_encounters_15",
    prerequisite_ability_id: 9, required_level: 4, point_cost: 1,
  },
  {
    ability_id: 11, ability_code: "gadget_efficiency", name: "Gadget Efficiency", branch: "utility", type: "passive",
    description: "Increases maximum special gadget charges by 1.",
    effect_code: "special_gadget_capacity_plus_1",
    prerequisite_ability_id: 10, required_level: 6, point_cost: 2,
  },
  {
    ability_id: 12, ability_code: "rapid_recharge", name: "Rapid Recharge", branch: "utility", type: "passive",
    description: "Reduces special gadget cooldowns by 1 turn, to a minimum of 1.",
    effect_code: "special_cooldown_minus_1",
    prerequisite_ability_id: 11, required_level: 8, point_cost: 2,
  },
];

export const suitSeedData = [
  { suit_id: 1, suit_code: "original_suit", name: "Original Suit", description: "Strider's original lightweight suit, designed for balanced combat and mobility.", ability_name: "Battle Instinct", ability_description: "Doubles focus generation for three turns.", effect_code: "focus_generation_double_3", price_credits: 0, unlock_at_mission_id: null, ability_cooldown_turns: 6 },
  { suit_id: 2, suit_code: "titan_suit", name: "Titan Suit", description: "A reinforced combat suit designed to withstand powerful enemy attacks.", ability_name: "Kinetic Shield", ability_description: "Reduces incoming damage by 50% for two turns and converts a portion of prevented damage into focus.", effect_code: "kinetic_shield_2", price_credits: 500, unlock_at_mission_id: 3, ability_cooldown_turns: 8 },
  { suit_id: 3, suit_code: "apex_suit", name: "Apex Suit", description: "An advanced technological suit designed to maximise gadget effectiveness.", ability_name: "System Override", ability_description: "Restores one charge per special gadget and reduces remaining gadget cooldowns by two turns.", effect_code: "system_override", price_credits: 900, unlock_at_mission_id: 6, ability_cooldown_turns: 10 },
];

// Achievement catalogue. Player ownership is listed separately below.
export const achievementSeedData = [
  {
    achievement_id: 1, category: "campaign", achievement_code: "first_steps", name: "First Steps",
    description: "Complete the tutorial.",
    trigger_code: "tutorial_complete",
  },
  {
    achievement_id: 2, category: "campaign", achievement_code: "city_protector", name: "City Protector",
    description: "Complete Mission 1.",
    trigger_code: "mission_1_complete",
  },
  {
    achievement_id: 3, category: "campaign", achievement_code: "guardian", name: "Guardian",
    description: "Successfully complete a civilian rescue objective.",
    trigger_code: "civilian_rescue_complete",
  },
  {
    achievement_id: 4, category: "campaign", achievement_code: "shadow_legend", name: "Shadow Legend",
    description: "Complete the main campaign.",
    trigger_code: "campaign_complete",
  },
  {
    achievement_id: 5, category: "campaign", achievement_code: "perfectionist", name: "Perfectionist",
    description: "Complete every main mission's optional objective.",
    trigger_code: "all_optional_complete",
  },
  {
    achievement_id: 6, category: "combat", achievement_code: "untouchable", name: "Untouchable",
    description: "Complete a main mission without receiving damage.",
    trigger_code: "mission_no_damage",
  },
  {
    achievement_id: 7, category: "combat", achievement_code: "combo_specialist", name: "Combo Specialist",
    description: "Reach a combo of 10.",
    trigger_code: "combo_10",
  },
  {
    achievement_id: 8, category: "combat", achievement_code: "peak_performance", name: "Peak Performance",
    description: "Achieve S rank in a main mission.",
    trigger_code: "main_mission_s_rank",
  },
  {
    achievement_id: 9, category: "equipment", achievement_code: "fully_equipped", name: "Fully Equipped",
    description: "Own all six gadgets.",
    trigger_code: "all_gadgets_owned",
  },
  {
    achievement_id: 10, category: "equipment", achievement_code: "master_engineer", name: "Master Engineer",
    description: "Fully upgrade all six gadgets.",
    trigger_code: "all_gadgets_max_upgrade",
  },
  {
    achievement_id: 11, category: "equipment", achievement_code: "suit_collector", name: "Suit Collector",
    description: "Own all three suits.",
    trigger_code: "all_suits_owned",
  },
  {
    achievement_id: 12, category: "progression", achievement_code: "skilled_operative", name: "Skilled Operative",
    description: "Unlock every ability in one skill tree branch.",
    trigger_code: "branch_complete",
  },
  {
    achievement_id: 13, category: "progression", achievement_code: "master_operative", name: "Master Operative",
    description: "Unlock all 12 abilities.",
    trigger_code: "all_abilities_unlocked",
  },
  {
    achievement_id: 14, category: "difficulty", achievement_code: "rising_challenge", name: "Rising Challenge",
    description: "Replay a main mission on a higher difficulty than the previous highest completion.",
    trigger_code: "higher_difficulty_clear",
  },
  {
    achievement_id: 15, category: "difficulty", achievement_code: "triple_threat", name: "Triple Threat",
    description: "Complete the same main mission on all three difficulties.",
    trigger_code: "all_difficulties_clear",
  },
  {
    achievement_id: 16, category: "difficulty", achievement_code: "unstoppable", name: "Unstoppable",
    description: "Complete a main mission on Hard.",
    trigger_code: "hard_main_clear",
  },
  {
    achievement_id: 17, category: "difficulty", achievement_code: "elite_operative", name: "Elite Operative",
    description: "Achieve S rank on Hard.",
    trigger_code: "hard_s_rank",
  },
  {
    achievement_id: 18, category: "difficulty", achievement_code: "ultimate_protector", name: "Ultimate Protector",
    description: "Complete every main mission on Hard.",
    trigger_code: "all_main_hard_clear",
  },
];

// Shared values used by the current combat, reward and progression calculations.
export const xpThresholds = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700, 3250, 3850, 4500, 5200, 5950, 6750, 7600, 8500, 9450, 10450];
export const gameBalance = {
  maxLevel: 20, abilityPointsPerLevel: 1,
  starting: { health: 100, attack: 15, focus: 0, maxFocus: 100, resistance: 0, combo: 0, xp: 0, abilityPoints: 0, credits: 0 },
  difficulty: { easy: { enemyHealth: 0.8, enemyDamage: 0.7 }, normal: { enemyHealth: 1, enemyDamage: 1 }, hard: { enemyHealth: 1.3, enemyDamage: 1.5 } },
  rewardPercent: { firstClear: 100, replay: 25, tutorialReplay: 0 },
  rewardRounding: "floor to integer credits and XP",
  comboDamageMultiplier: { below5: 1, from5: 1.25, from10: 1.5 },
  focus: { attackGain: 10, dodgeGain: 10, finisherCost: 50, finisherMinCombo: 5, finisherDamage: 60 },
  score: { completion: 50, damageAvoidanceMax: 20, turnEfficiencyMax: 20, optionalObjective: 10, targetTurnsByMission: { 1: 25 } },
  ranks: { S: [90, 100], A: [75, 89], B: [60, 74], C: [50, 59], F: [0, 49] },
};

// CA1 demo players use fixed IDs. Their levels are derived from XP at runtime.
export const userSeedData = [
  {
    user_id: "test-01", username: "NewRecruit", password: null, credits: 0, xp: 0, ability_points: 0,
    hub_onboarding_step: 0, equipped_suit_id: 1, equipped_title_id: null,
  },
  {
    user_id: "test-02", username: "Rookie", password: null, credits: 100, xp: 100, ability_points: 1,
    hub_onboarding_step: 5, equipped_suit_id: 1, equipped_title_id: null,
  },
  {
    user_id: "test-03", username: "Strider", password: null, credits: 0, xp: 100, ability_points: 0,
    hub_onboarding_step: 6, equipped_suit_id: 1, equipped_title_id: 1,
  },
  {
    user_id: "test-04", username: "Nightfall", password: null, credits: 300, xp: 300, ability_points: 2,
    hub_onboarding_step: 6, equipped_suit_id: 1, equipped_title_id: 2,
  },
  {
    user_id: "test-05", username: "Spectre", password: null, credits: 50, xp: 100, ability_points: 0,
    hub_onboarding_step: 6, equipped_suit_id: 1, equipped_title_id: null,
  },
  {
    user_id: "test-06", username: "Phantom", password: null, credits: 200, xp: 300, ability_points: 1,
    hub_onboarding_step: 6, equipped_suit_id: 1, equipped_title_id: 8,
  },
  {
    user_id: "test-07", username: "Vanguard", password: null, credits: 400, xp: 600, ability_points: 1,
    hub_onboarding_step: 6, equipped_suit_id: 1, equipped_title_id: 3,
  },
  {
    user_id: "test-08", username: "Sentinel", password: null, credits: 350, xp: 400, ability_points: 0,
    hub_onboarding_step: 6, equipped_suit_id: 1, equipped_title_id: 17,
  },
  {
    user_id: "test-09", username: "Apex", password: null, credits: 4500, xp: 10450, ability_points: 1,
    hub_onboarding_step: 6, equipped_suit_id: 3, equipped_title_id: 18,
  },
];

// Each row is an unlocked mission. Missions with no row are locked.
export const playerMissionSeedData = [
  {
    user_id: "test-01", mission_id: 0, completion_count: 0, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-02", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-02", mission_id: 1, completion_count: 0, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-03", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-03", mission_id: 1, completion_count: 0, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-04", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  // Nightfall's prepared Normal replay was saved after playing through the mission resolver.
  {
    user_id: "test-04", mission_id: 1, completion_count: 1, attempt_status: "active", attempt_id: "test-04-m1-02",
    difficulty: "normal", checkpoint_number: 1,
    active_state: nightfallReplay.currentState,
    recovery_state: nightfallReplay.checkpointState,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-04", mission_id: 2, completion_count: 0, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-05", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-05", mission_id: 1, completion_count: 0, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-06", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-06", mission_id: 1, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-06", mission_id: 2, completion_count: 0, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-07", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-07", mission_id: 1, completion_count: 7, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-07", mission_id: 2, completion_count: 0, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-08", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-08", mission_id: 1, completion_count: 3, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-08", mission_id: 2, completion_count: 0, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-09", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 0,
  },
  {
    user_id: "test-09", mission_id: 1, completion_count: 3, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-09", mission_id: 2, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-09", mission_id: 3, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-09", mission_id: 4, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-09", mission_id: 5, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-09", mission_id: 6, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-09", mission_id: 7, completion_count: 1, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
  {
    user_id: "test-09", mission_id: 8, completion_count: 27, attempt_status: "available", attempt_id: null,
    difficulty: null, checkpoint_number: 0,
    active_state: null, recovery_state: null,
    optional_bonus_claimed: 1,
  },
];

// Each row names the gadget ID from the catalogue. Upgrade level 0 is the base gadget.
export const playerGadgetSeedData = [
  { user_id: "test-01", gadget_id: 1, upgrade_level: 0 },
  { user_id: "test-02", gadget_id: 1, upgrade_level: 0 },
  { user_id: "test-03", gadget_id: 1, upgrade_level: 0 },
  { user_id: "test-03", gadget_id: 2, upgrade_level: 0 },
  { user_id: "test-04", gadget_id: 1, upgrade_level: 0 },
  { user_id: "test-05", gadget_id: 1, upgrade_level: 1 },
  { user_id: "test-06", gadget_id: 1, upgrade_level: 1 },
  { user_id: "test-06", gadget_id: 2, upgrade_level: 0 },
  { user_id: "test-07", gadget_id: 1, upgrade_level: 1 },
  { user_id: "test-07", gadget_id: 2, upgrade_level: 1 },
  { user_id: "test-08", gadget_id: 1, upgrade_level: 0 },
  { user_id: "test-08", gadget_id: 2, upgrade_level: 0 },
  { user_id: "test-09", gadget_id: 1, upgrade_level: 3 },
  { user_id: "test-09", gadget_id: 2, upgrade_level: 3 },
  { user_id: "test-09", gadget_id: 3, upgrade_level: 3 },
  { user_id: "test-09", gadget_id: 4, upgrade_level: 3 },
  { user_id: "test-09", gadget_id: 5, upgrade_level: 3 },
  { user_id: "test-09", gadget_id: 6, upgrade_level: 3 },
];

// Everyone owns the Original Suit. Apex also owns the two purchasable suits.
export const playerSuitSeedData = [
  { user_id: "test-01", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-02", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-03", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-04", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-05", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-06", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-07", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", suit_id: 1, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", suit_id: 2, acquired_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", suit_id: 3, acquired_at: "2027-01-02T00:00:00.000Z" },
];

// Abilities already unlocked by each demo player.
export const playerAbilitySeedData = [
  { user_id: "test-03", ability_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-05", ability_id: 5, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-06", ability_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-07", ability_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-07", ability_id: 2, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", ability_id: 5, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", ability_id: 9, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 2, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 3, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 4, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 5, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 6, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 7, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 8, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 9, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 10, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 11, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", ability_id: 12, unlocked_at: "2027-01-02T00:00:00.000Z" },
];

// Achievements already earned by each demo player.
export const playerAchievementSeedData = [
  { user_id: "test-02", achievement_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-03", achievement_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-04", achievement_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-04", achievement_id: 2, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-04", achievement_id: 3, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-05", achievement_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-06", achievement_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-06", achievement_id: 2, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-06", achievement_id: 3, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-06", achievement_id: 8, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-07", achievement_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-07", achievement_id: 2, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-07", achievement_id: 3, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-07", achievement_id: 8, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 2, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 3, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 6, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 7, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 8, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 14, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 15, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 16, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-08", achievement_id: 17, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 1, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 2, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 3, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 4, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 5, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 6, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 7, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 8, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 9, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 10, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 11, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 12, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 13, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 14, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 15, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 16, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 17, unlocked_at: "2027-01-02T00:00:00.000Z" },
  { user_id: "test-09", achievement_id: 18, unlocked_at: "2027-01-02T00:00:00.000Z" },
];

// Ready-to-insert rows for mission_results.
export const missionResultSeedData = [
  // Sample Tutorial results with predefined combat stats.
  {
    attempt_id: "test-02-m0-01", user_id: "test-02", mission_id: 0, difficulty: null,
    completed_at: "2027-01-01T00:00:00.000Z",
    turns_taken: 5, damage_received: 10, highest_combo: 3, optional_objective_met: 0,
    score: null, rank: null, credits_awarded: 100, xp_awarded: 100,
  },
  {
    attempt_id: "test-03-m0-01", user_id: "test-03", mission_id: 0, difficulty: null,
    completed_at: "2027-01-01T00:00:00.000Z",
    turns_taken: 4, damage_received: 0, highest_combo: 4, optional_objective_met: 0,
    score: null, rank: null, credits_awarded: 100, xp_awarded: 100,
  },
  {
    attempt_id: "test-04-m0-01", user_id: "test-04", mission_id: 0, difficulty: null,
    completed_at: "2027-01-01T00:00:00.000Z",
    turns_taken: 6, damage_received: 20, highest_combo: 3, optional_objective_met: 0,
    score: null, rank: null, credits_awarded: 100, xp_awarded: 100,
  },
  {
    attempt_id: "test-05-m0-01", user_id: "test-05", mission_id: 0, difficulty: null,
    completed_at: "2027-01-01T00:00:00.000Z",
    turns_taken: 7, damage_received: 30, highest_combo: 2, optional_objective_met: 0,
    score: null, rank: null, credits_awarded: 100, xp_awarded: 100,
  },
  {
    attempt_id: "test-06-m0-01", user_id: "test-06", mission_id: 0, difficulty: null,
    completed_at: "2027-01-01T00:00:00.000Z",
    turns_taken: 5, damage_received: 10, highest_combo: 4, optional_objective_met: 0,
    score: null, rank: null, credits_awarded: 100, xp_awarded: 100,
  },
  {
    attempt_id: "test-07-m0-01", user_id: "test-07", mission_id: 0, difficulty: null,
    completed_at: "2027-01-01T00:00:00.000Z",
    turns_taken: 5, damage_received: 0, highest_combo: 4, optional_objective_met: 0,
    score: null, rank: null, credits_awarded: 100, xp_awarded: 100,
  },
  {
    attempt_id: "test-08-m0-01", user_id: "test-08", mission_id: 0, difficulty: null,
    completed_at: "2027-01-01T00:00:00.000Z",
    turns_taken: 4, damage_received: 0, highest_combo: 4, optional_objective_met: 0,
    score: null, rank: null, credits_awarded: 100, xp_awarded: 100,
  },
  {
    attempt_id: "test-09-m0-01", user_id: "test-09", mission_id: 0, difficulty: null,
    completed_at: "2027-01-01T00:00:00.000Z",
    turns_taken: 4, damage_received: 0, highest_combo: 4, optional_objective_met: 0,
    score: null, rank: null, credits_awarded: 100, xp_awarded: 100,
  },

  // Mission 1 results. The listed credits include the optional bonus where earned.
  {
    attempt_id: "test-04-m1-01", user_id: "test-04", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:01:00.000Z",
    turns_taken: 35, damage_received: 70, highest_combo: 5, optional_objective_met: 0,
    score: 70, rank: "B", credits_awarded: 200, xp_awarded: 200,
  },
  {
    attempt_id: "test-06-m1-01", user_id: "test-06", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:01:00.000Z",
    turns_taken: 24, damage_received: 25, highest_combo: 8, optional_objective_met: 1,
    score: 95, rank: "S", credits_awarded: 250, xp_awarded: 200,
  },
  {
    attempt_id: "test-07-m1-01", user_id: "test-07", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:01:00.000Z",
    turns_taken: 25, damage_received: 50, highest_combo: 8, optional_objective_met: 1,
    score: 90, rank: "S", credits_awarded: 250, xp_awarded: 200,
  },
  {
    attempt_id: "test-07-m1-02", user_id: "test-07", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:02:00.000Z",
    turns_taken: 24, damage_received: 30, highest_combo: 9, optional_objective_met: 1,
    score: 94, rank: "S", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-07-m1-03", user_id: "test-07", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:03:00.000Z",
    turns_taken: 28, damage_received: 40, highest_combo: 8, optional_objective_met: 1,
    score: 90, rank: "S", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-07-m1-04", user_id: "test-07", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:04:00.000Z",
    turns_taken: 26, damage_received: 35, highest_combo: 7, optional_objective_met: 0,
    score: 82, rank: "A", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-07-m1-05", user_id: "test-07", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:05:00.000Z",
    turns_taken: 23, damage_received: 40, highest_combo: 8, optional_objective_met: 1,
    score: 92, rank: "S", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-07-m1-06", user_id: "test-07", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:06:00.000Z",
    turns_taken: 30, damage_received: 45, highest_combo: 6, optional_objective_met: 1,
    score: 88, rank: "A", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-07-m1-07", user_id: "test-07", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:07:00.000Z",
    turns_taken: 22, damage_received: 30, highest_combo: 9, optional_objective_met: 1,
    score: 94, rank: "S", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-08-m1-01", user_id: "test-08", mission_id: 1, difficulty: "easy",
    completed_at: "2027-01-01T00:01:00.000Z",
    turns_taken: 22, damage_received: 30, highest_combo: 8, optional_objective_met: 1,
    score: 94, rank: "S", credits_awarded: 250, xp_awarded: 200,
  },
  {
    attempt_id: "test-08-m1-02", user_id: "test-08", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:02:00.000Z",
    turns_taken: 20, damage_received: 25, highest_combo: 10, optional_objective_met: 1,
    score: 95, rank: "S", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-08-m1-03", user_id: "test-08", mission_id: 1, difficulty: "hard",
    completed_at: "2027-01-01T00:03:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-09-m1-01", user_id: "test-09", mission_id: 1, difficulty: "easy",
    completed_at: "2027-01-01T00:01:00.000Z",
    turns_taken: 22, damage_received: 30, highest_combo: 10, optional_objective_met: 1,
    score: 94, rank: "S", credits_awarded: 250, xp_awarded: 200,
  },
  {
    attempt_id: "test-09-m1-02", user_id: "test-09", mission_id: 1, difficulty: "normal",
    completed_at: "2027-01-01T00:02:00.000Z",
    turns_taken: 23, damage_received: 40, highest_combo: 10, optional_objective_met: 1,
    score: 92, rank: "S", credits_awarded: 50, xp_awarded: 50,
  },
  {
    attempt_id: "test-09-m1-03", user_id: "test-09", mission_id: 1, difficulty: "hard",
    completed_at: "2027-01-01T00:03:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 50, xp_awarded: 50,
  },

  // Apex's synthetic campaign clears. Missions 2?8 have no CA1 gameplay.
  {
    attempt_id: "test-09-m2-01", user_id: "test-09", mission_id: 2, difficulty: "hard",
    completed_at: "2027-01-01T00:04:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 375, xp_awarded: 300,
  },
  {
    attempt_id: "test-09-m3-01", user_id: "test-09", mission_id: 3, difficulty: "hard",
    completed_at: "2027-01-01T00:05:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 500, xp_awarded: 400,
  },
  {
    attempt_id: "test-09-m4-01", user_id: "test-09", mission_id: 4, difficulty: "hard",
    completed_at: "2027-01-01T00:06:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 625, xp_awarded: 500,
  },
  {
    attempt_id: "test-09-m5-01", user_id: "test-09", mission_id: 5, difficulty: "hard",
    completed_at: "2027-01-01T00:07:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 750, xp_awarded: 600,
  },
  {
    attempt_id: "test-09-m6-01", user_id: "test-09", mission_id: 6, difficulty: "hard",
    completed_at: "2027-01-01T00:08:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 875, xp_awarded: 700,
  },
  {
    attempt_id: "test-09-m7-01", user_id: "test-09", mission_id: 7, difficulty: "hard",
    completed_at: "2027-01-01T00:09:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 1000, xp_awarded: 800,
  },
  {
    attempt_id: "test-09-m8-01", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:10:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 1125, xp_awarded: 900,
  },

  // Apex's 26 additional synthetic Mission 8 replays.
  {
    attempt_id: "test-09-m8-02", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:11:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-03", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:12:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-04", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:13:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-05", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:14:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-06", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:15:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-07", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:16:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-08", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:17:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-09", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:18:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-10", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:19:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-11", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:20:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-12", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:21:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-13", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:22:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-14", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:23:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-15", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:24:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-16", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:25:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-17", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:26:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-18", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:27:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-19", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:28:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-20", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:29:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-21", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:30:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-22", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:31:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-23", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:32:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-24", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:33:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-25", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:34:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-26", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:35:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
  {
    attempt_id: "test-09-m8-27", user_id: "test-09", mission_id: 8, difficulty: "hard",
    completed_at: "2027-01-01T00:36:00.000Z",
    turns_taken: 25, damage_received: 0, highest_combo: 12, optional_objective_met: 1,
    score: 100, rank: "S", credits_awarded: 225, xp_awarded: 225,
  },
];
