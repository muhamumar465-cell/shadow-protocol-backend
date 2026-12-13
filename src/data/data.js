// Catalogue IDs stay stable; display order is independent of gadget_id.
const missionTitles = [
  "Tutorial", "A City on Edge", "Ghost Signals", "The Enforcer",
  "Blackout", "Breaking Point", "Project Dominion",
  "Point of No Return", "Shadow Protocol",
];
const optionalRewards = [0, 50, 75, 100, 125, 150, 175, 200, 225];

export const missionSeedData = missionTitles.map((title, mission_id) => {
  const base = mission_id === 0 ? 100 : mission_id * 100 + 100;
  return {
    mission_id,
    title,
    description: mission_id === 0 ? "Placeholder tutorial description." : `Placeholder description for Mission ${mission_id}.`,
    main_objective: mission_id === 0 ? "Complete the tutorial." : `Complete the main objective for Mission ${mission_id}.`,
    optional_objective: mission_id === 0 ? null : `Complete the optional objective for Mission ${mission_id}.`,
    has_mini_boss: [3, 6, 8].includes(mission_id) ? 1 : 0,
    base_reward_credits: base,
    replay_reward_credits: mission_id === 0 ? 0 : base / 4,
    optional_reward_credits: optionalRewards[mission_id],
    base_reward_xp: base,
    replay_reward_xp: mission_id === 0 ? 0 : base / 4,
  };
});

export const gadgetSeedData = [
  { gadget_id: 1, gadget_code: "tether_launcher", name: "Tether Launcher", description: "Fires regenerating tether projectiles to damage enemies.", effect_code: "tether_damage_10", unlock_at_mission_id: null, price_credits: 0, base_max_charges: 5, cooldown_turns: 0, recharge_turns: 3, display_order: 1 },
  { gadget_id: 2, gadget_code: "anchor_shot", name: "Anchor Shot", description: "Launches a powerful projectile that deals significant damage and interrupts suitable enemy attacks.", effect_code: "anchor_damage_30_interrupt", unlock_at_mission_id: 1, price_credits: 100, base_max_charges: 3, cooldown_turns: 3, recharge_turns: null, display_order: 2 },
  { gadget_id: 3, gadget_code: "snare_charge", name: "Snare Charge", description: "Deploys a device that restrains multiple enemies simultaneously.", effect_code: "group_restrain_1", unlock_at_mission_id: 4, price_credits: 400, base_max_charges: 2, cooldown_turns: 5, recharge_turns: null, display_order: 5 },
  { gadget_id: 4, gadget_code: "arc_net", name: "Arc Net", description: "Releases an electrified net that disrupts electronics and temporarily disables susceptible enemies.", effect_code: "disrupt_1", unlock_at_mission_id: 2, price_credits: 200, base_max_charges: 3, cooldown_turns: 4, recharge_turns: null, display_order: 3 },
  { gadget_id: 5, gadget_code: "mirage_decoy", name: "Mirage Decoy", description: "Projects a holographic duplicate of Strider to distract enemies and redirect incoming attacks.", effect_code: "redirect_next_attack", unlock_at_mission_id: 5, price_credits: 500, base_max_charges: 2, cooldown_turns: 4, recharge_turns: null, display_order: 6 },
  { gadget_id: 6, gadget_code: "pulse_breaker", name: "Pulse Breaker", description: "Emits a concentrated kinetic pulse that breaks enemy guards and exposes vulnerable targets to follow-up attacks.", effect_code: "pulse_damage_20_guard_break", unlock_at_mission_id: 3, price_credits: 300, base_max_charges: 2, cooldown_turns: 4, recharge_turns: null, display_order: 4 },
];

// Override values are final effective values at that level; null means retain the prior value.
export const gadgetUpgradeSeedData = [
  [1, 1, 50, "Increases maximum ammunition capacity by 2.", "tether_capacity_7", 7, null, null],
  [1, 2, 100, "Reduces ammunition regeneration interval to 2 turns.", "tether_recharge_2", 7, null, 2],
  [1, 3, 200, "Increases projectile damage by 5.", "tether_damage_plus_5", 7, null, 2],
  [2, 1, 100, "Increases impact damage by 10.", "anchor_damage_plus_10", null, null, null],
  [2, 2, 150, "Reduces activation cooldown by 1 turn.", "anchor_cooldown_minus_1", null, 2, null],
  [2, 3, 250, "Improves interruption effectiveness against eligible resistant enemies.", "anchor_resistant_interrupt", null, 2, null],
  [4, 1, 100, "Extends disruption duration by 1 turn.", "arc_disruption_plus_1", null, null, null],
  [4, 2, 200, "Increases maximum charges by 1.", "arc_capacity_4", 4, null, null],
  [4, 3, 300, "Reduces activation cooldown by 1 turn.", "arc_cooldown_3", 4, 3, null],
  [6, 1, 150, "Extends guard vulnerability by 1 turn.", "pulse_vulnerability_plus_1", null, null, null],
  [6, 2, 250, "Reduces activation cooldown by 1 turn.", "pulse_cooldown_3", null, 3, null],
  [6, 3, 350, "Increases kinetic damage by 10.", "pulse_damage_plus_10", null, 3, null],
  [3, 1, 200, "Extends restraint duration by 1 turn.", "snare_restrain_plus_1", null, null, null],
  [3, 2, 300, "Increases maximum charges by 1.", "snare_capacity_3", 3, null, null],
  [3, 3, 400, "Reduces activation cooldown by 1 turn.", "snare_cooldown_4", 3, 4, null],
  [5, 1, 250, "Extends distraction duration by 1 turn.", "mirage_distraction_plus_1", null, null, null],
  [5, 2, 350, "Reduces activation cooldown by 1 turn.", "mirage_cooldown_3", null, 3, null],
  [5, 3, 450, "Increases maximum charges by 1.", "mirage_capacity_3", 3, 3, null],
].map(([gadget_id, level, price_credits, description, effect_code, max_charges_override, cooldown_turns_override, recharge_turns_override]) => ({
  gadget_id, level, price_credits, description, effect_code,
  max_charges_override, cooldown_turns_override, recharge_turns_override,
}));

// Each branch is listed in prerequisite order, tiers 1 through 4.
export const abilitySeedData = [
  [1, "swing_kick", "Swing Kick", "combat", "active", "Performs a powerful swinging kick that deals 25 damage.", "swing_kick_25", null, 2, 1],
  [2, "power_strike", "Power Strike", "combat", "active", "Delivers a concentrated attack that deals 40 damage.", "power_strike_40", 1, 4, 1],
  [3, "damage_boost", "Damage Boost", "combat", "passive", "Permanently increases base attack damage by 20%.", "attack_plus_20_percent", 2, 6, 2],
  [4, "combo_boost", "Combo Boost", "combat", "passive", "Doubles combo generation from eligible successful actions.", "combo_generation_double", 3, 8, 2],
  [5, "perfect_dodge", "Perfect Dodge", "defence", "active", "Evades a suitable incoming attack and generates 15 focus.", "perfect_dodge_focus_15", null, 2, 1],
  [6, "counterattack", "Counterattack", "defence", "active", "Retaliates following a successful dodge, dealing 25 damage.", "counterattack_25", 5, 4, 1],
  [7, "health_boost", "Health Boost", "defence", "passive", "Permanently increases maximum health by 25 HP.", "health_plus_25", 6, 6, 2],
  [8, "damage_resistance", "Damage Resistance", "defence", "passive", "Permanently reduces incoming damage by 15%.", "resistance_plus_15_percent", 7, 8, 2],
  [9, "focus_boost", "Focus Boost", "utility", "passive", "Increases focus generation by 25%.", "focus_generation_plus_25_percent", null, 2, 1],
  [10, "quick_recovery", "Quick Recovery", "utility", "passive", "Restores 15 HP between encounters.", "heal_between_encounters_15", 9, 4, 1],
  [11, "gadget_efficiency", "Gadget Efficiency", "utility", "passive", "Increases maximum special gadget charges by 1.", "special_gadget_capacity_plus_1", 10, 6, 2],
  [12, "rapid_recharge", "Rapid Recharge", "utility", "passive", "Reduces special gadget cooldowns by 1 turn, to a minimum of 1.", "special_cooldown_minus_1", 11, 8, 2],
].map(([ability_id, ability_code, name, branch, type, description, effect_code, prerequisite_ability_id, required_level, point_cost]) => ({
  ability_id, ability_code, name, branch, type, description, effect_code,
  prerequisite_ability_id, required_level, point_cost,
}));

export const suitSeedData = [
  { suit_id: 1, suit_code: "original_suit", name: "Original Suit", description: "Strider's original lightweight suit, designed for balanced combat and mobility.", ability_name: "Battle Instinct", ability_description: "Doubles focus generation for three turns.", effect_code: "focus_generation_double_3", price_credits: 0, unlock_at_mission_id: null, ability_cooldown_turns: 6 },
  { suit_id: 2, suit_code: "titan_suit", name: "Titan Suit", description: "A reinforced combat suit designed to withstand powerful enemy attacks.", ability_name: "Kinetic Shield", ability_description: "Reduces incoming damage by 50% for two turns and converts a portion of prevented damage into focus.", effect_code: "kinetic_shield_2", price_credits: 500, unlock_at_mission_id: 3, ability_cooldown_turns: 8 },
  { suit_id: 3, suit_code: "apex_suit", name: "Apex Suit", description: "An advanced technological suit designed to maximise gadget effectiveness.", ability_name: "System Override", ability_description: "Restores one charge per special gadget and reduces remaining gadget cooldowns by two turns.", effect_code: "system_override", price_credits: 900, unlock_at_mission_id: 6, ability_cooldown_turns: 10 },
];

export const achievementSeedData = [
  ["campaign", "first_steps", "First Steps", "Complete the tutorial.", "tutorial_complete"],
  ["campaign", "city_protector", "City Protector", "Complete Mission 1.", "mission_1_complete"],
  ["campaign", "guardian", "Guardian", "Successfully complete a civilian rescue objective.", "civilian_rescue_complete"],
  ["campaign", "shadow_legend", "Shadow Legend", "Complete the main campaign.", "campaign_complete"],
  ["campaign", "perfectionist", "Perfectionist", "Complete every main mission's optional objective.", "all_optional_complete"],
  ["combat", "untouchable", "Untouchable", "Complete a main mission without receiving damage.", "mission_no_damage"],
  ["combat", "combo_specialist", "Combo Specialist", "Reach a combo of 10.", "combo_10"],
  ["combat", "peak_performance", "Peak Performance", "Achieve S rank in a main mission.", "main_mission_s_rank"],
  ["equipment", "fully_equipped", "Fully Equipped", "Own all six gadgets.", "all_gadgets_owned"],
  ["equipment", "master_engineer", "Master Engineer", "Fully upgrade all six gadgets.", "all_gadgets_max_upgrade"],
  ["equipment", "suit_collector", "Suit Collector", "Own all three suits.", "all_suits_owned"],
  ["progression", "skilled_operative", "Skilled Operative", "Unlock every ability in one skill tree branch.", "branch_complete"],
  ["progression", "master_operative", "Master Operative", "Unlock all 12 abilities.", "all_abilities_unlocked"],
  ["difficulty", "rising_challenge", "Rising Challenge", "Replay a main mission on a higher difficulty than the previous highest completion.", "higher_difficulty_clear"],
  ["difficulty", "triple_threat", "Triple Threat", "Complete the same main mission on all three difficulties.", "all_difficulties_clear"],
  ["difficulty", "unstoppable", "Unstoppable", "Complete a main mission on Hard.", "hard_main_clear"],
  ["difficulty", "elite_operative", "Elite Operative", "Achieve S rank on Hard.", "hard_s_rank"],
  ["difficulty", "ultimate_protector", "Ultimate Protector", "Complete every main mission on Hard.", "all_main_hard_clear"],
].map(([category, achievement_code, name, description, trigger_code], index) => ({
  achievement_id: index + 1, category, achievement_code, name, description, trigger_code,
}));

// Configuration only. Combat, reward and progression calculations are implemented later.
export const xpThresholds = [0, 100, 250, 450, 700, 1000, 1350, 1750, 2200, 2700, 3250, 3850, 4500, 5200, 5950, 6750, 7600, 8500, 9450, 10450];
export const gameBalance = {
  maxLevel: 20, abilityPointsPerLevel: 1,
  starting: { health: 100, attack: 15, focus: 0, maxFocus: 100, resistance: 0, combo: 0, xp: 0, abilityPoints: 0, credits: 0 },
  difficulty: { easy: { enemyHealth: 0.8, enemyDamage: 0.7 }, normal: { enemyHealth: 1, enemyDamage: 1 }, hard: { enemyHealth: 1.3, enemyDamage: 1.5 } },
  rewardPercent: { firstClear: 100, higherDifficultyCredits: 50, higherDifficultyXp: 75, replay: 25, tutorialReplay: 0 },
  rewardRounding: "floor to integer credits and XP",
  comboDamageMultiplier: { below5: 1, from5: 1.25, from10: 1.5 },
  focus: { attackGain: 10, dodgeGain: 15, finisherCost: 50, finisherMinCombo: 5, finisherDamage: 60 },
  score: { completion: 50, damageAvoidanceMax: 20, turnEfficiencyMax: 20, optionalObjective: 10 },
  ranks: { S: [90, 100], A: [75, 89], B: [60, 74], C: [50, 59], F: [0, 49] },
};

export const tutorialHubIntro = [
  "Missions unlock as you progress. Completed missions remain available to replay.",
  "Missions award credits, which you can spend on gadgets and suits.",
  "Missions also award XP. Gaining levels gives you ability points.",
  "Abilities cost points and may require a certain level or another ability first.",
  "You own the Tether Launcher. Gadgets use charges, and other gadgets can be purchased and upgraded when available.",
  "Each suit lists an ability and effect. You can equip owned suits and purchase others as they unlock.",
  "Achievements mark milestones. First Steps marks your tutorial completion, and unlocked achievements can be equipped as titles.",
  "Main mission results will be scored for completion, damage avoided, turn efficiency, and optional objectives. Tutorial 0 has no score or rank.",
  "Main missions will offer Easy, Normal, and Hard difficulty. Tutorial 0 has no difficulty setting.",
  "Main mission checkpoints will let Save & Exit resume from the latest checkpoint. Tutorial 0 resumes from its briefing."
];

// Fixed demo IDs make reruns safe. Gameplay will create real player IDs later.
export const userSeedData = [
  { user_id: "01", username: "tutorial_demo", credits: 0, xp: 0, ability_points: 0, equipped_suit_id: 1, equipped_title_id: null },
  { user_id: "02", username: "active_demo", credits: 100, xp: 100, ability_points: 1, equipped_suit_id: 1, equipped_title_id: null },
  { user_id: "03", username: "paused_demo", credits: 250, xp: 600, ability_points: 1, equipped_suit_id: 1, equipped_title_id: 2 },
];

const missionOneStartState = JSON.stringify({
  health: 100, focus: 0, combo: 0, isDodging: false, decoyHitsRemaining: 0,
  gadgets: { tether_launcher: { charges: 5, cooldownRemaining: 0, rechargeProgress: 0 } },
  enemies: [
    { enemyId: "mission_1_enemy_1", enemyType: "standard", health: 50, status: "active", statusTurnsRemaining: 0, controlImmunityTurnsRemaining: 0 },
    { enemyId: "mission_1_enemy_2", enemyType: "standard", health: 50, status: "active", statusTurnsRemaining: 0, controlImmunityTurnsRemaining: 0 },
  ],
  encounterStage: "opening", turnNumber: 1,
  mainObjectiveCompleted: false, optionalObjectiveCompleted: false,
  attemptSnapshot: { difficulty: "normal", equippedSuitCode: "original_suit", abilityCodes: [], gadgetUpgradeLevels: { tether_launcher: 0 } },
});
const missionOneActiveState = JSON.stringify({
  health: 85, focus: 20, combo: 2, isDodging: false, decoyHitsRemaining: 0,
  gadgets: { tether_launcher: { charges: 4, cooldownRemaining: 0, rechargeProgress: 1 } },
  enemies: [
    { enemyId: "mission_1_enemy_1", enemyType: "standard", health: 20, status: "active", statusTurnsRemaining: 0, controlImmunityTurnsRemaining: 0 },
    { enemyId: "mission_1_enemy_2", enemyType: "standard", health: 50, status: "active", statusTurnsRemaining: 0, controlImmunityTurnsRemaining: 0 },
  ],
  encounterStage: "before_checkpoint", turnNumber: 3,
  mainObjectiveCompleted: false, optionalObjectiveCompleted: false,
  attemptSnapshot: { difficulty: "normal", equippedSuitCode: "original_suit", abilityCodes: [], gadgetUpgradeLevels: { tether_launcher: 0 } },
});
const missionThreePausedState = JSON.stringify({
  health: 70, focus: 30, combo: 3, isDodging: false, decoyHitsRemaining: 0,
  gadgets: {
    tether_launcher: { charges: 4, cooldownRemaining: 0, rechargeProgress: 1 },
    anchor_shot: { charges: 2, cooldownRemaining: 0, rechargeProgress: 0 },
    arc_net: { charges: 2, cooldownRemaining: 1, rechargeProgress: 0 },
  },
  enemies: [
    { enemyId: "mission_3_enemy_1", enemyType: "standard", health: 30, status: "active", statusTurnsRemaining: 0, controlImmunityTurnsRemaining: 0 },
    { enemyId: "mission_3_enemy_2", enemyType: "brute", health: 80, status: "stunned", statusTurnsRemaining: 1, controlImmunityTurnsRemaining: 0 },
    { enemyId: "mission_3_mini_boss", enemyType: "mini_boss", health: 150, status: "active", statusTurnsRemaining: 0, controlImmunityTurnsRemaining: 1 },
  ],
  encounterStage: "after_checkpoint", turnNumber: 8,
  mainObjectiveCompleted: false, optionalObjectiveCompleted: false,
  attemptSnapshot: { difficulty: "hard", equippedSuitCode: "original_suit", abilityCodes: ["swing_kick", "power_strike"], gadgetUpgradeLevels: { tether_launcher: 0, anchor_shot: 1, arc_net: 0 } },
});

export const playerMissionSeedData = [
  { user_id: "01", mission_id: 0, completion_count: 0, attempt_status: "available", attempt_id: null, difficulty: null, checkpoint_number: 0, active_state: null, recovery_state: null, optional_bonus_claimed: 0 },
  { user_id: "02", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null, difficulty: null, checkpoint_number: 0, active_state: null, recovery_state: null, optional_bonus_claimed: 0 },
  { user_id: "02", mission_id: 1, completion_count: 0, attempt_status: "active", attempt_id: "demo-02-mission-1", difficulty: "normal", checkpoint_number: 0, active_state: missionOneActiveState, recovery_state: missionOneStartState, optional_bonus_claimed: 0 },
  { user_id: "03", mission_id: 0, completion_count: 1, attempt_status: "available", attempt_id: null, difficulty: null, checkpoint_number: 0, active_state: null, recovery_state: null, optional_bonus_claimed: 0 },
  { user_id: "03", mission_id: 1, completion_count: 1, attempt_status: "available", attempt_id: null, difficulty: null, checkpoint_number: 0, active_state: null, recovery_state: null, optional_bonus_claimed: 1 },
  { user_id: "03", mission_id: 2, completion_count: 1, attempt_status: "available", attempt_id: null, difficulty: null, checkpoint_number: 0, active_state: null, recovery_state: null, optional_bonus_claimed: 0 },
  { user_id: "03", mission_id: 3, completion_count: 0, attempt_status: "paused", attempt_id: "demo-03-mission-3", difficulty: "hard", checkpoint_number: 1, active_state: missionThreePausedState, recovery_state: missionThreePausedState, optional_bonus_claimed: 0 },
];

export const playerGadgetSeedData = [
  { user_id: "01", gadget_id: 1, upgrade_level: 0 },
  { user_id: "02", gadget_id: 1, upgrade_level: 0 },
  { user_id: "03", gadget_id: 1, upgrade_level: 0 },
  { user_id: "03", gadget_id: 2, upgrade_level: 1 },
  { user_id: "03", gadget_id: 4, upgrade_level: 0 },
];
const acquiredAt = "2026-01-01T00:00:00.000Z";
export const playerSuitSeedData = [
  { user_id: "01", suit_id: 1, acquired_at: acquiredAt },
  { user_id: "02", suit_id: 1, acquired_at: acquiredAt },
  { user_id: "03", suit_id: 1, acquired_at: acquiredAt },
];
export const playerAbilitySeedData = [
  { user_id: "03", ability_id: 1, unlocked_at: acquiredAt },
  { user_id: "03", ability_id: 2, unlocked_at: acquiredAt },
];
export const playerAchievementSeedData = [
  { user_id: "02", achievement_id: 1, unlocked_at: acquiredAt },
  { user_id: "03", achievement_id: 1, unlocked_at: acquiredAt },
  { user_id: "03", achievement_id: 2, unlocked_at: acquiredAt },
];
export const missionResultSeedData = [
  { attempt_id: "demo-02-tutorial-clear", user_id: "02", mission_id: 0, difficulty: null, completed_at: acquiredAt, turns_taken: 4, damage_received: 0, highest_combo: 2, optional_objective_met: 0, score: null, rank: null, credits_awarded: 100, xp_awarded: 100 },
  { attempt_id: "demo-03-tutorial-clear", user_id: "03", mission_id: 0, difficulty: null, completed_at: acquiredAt, turns_taken: 5, damage_received: 10, highest_combo: 1, optional_objective_met: 0, score: null, rank: null, credits_awarded: 100, xp_awarded: 100 },
  { attempt_id: "demo-03-mission-1-clear", user_id: "03", mission_id: 1, difficulty: "normal", completed_at: acquiredAt, turns_taken: 8, damage_received: 20, highest_combo: 4, optional_objective_met: 1, score: 80, rank: "A", credits_awarded: 250, xp_awarded: 200 },
  { attempt_id: "demo-03-mission-2-clear", user_id: "03", mission_id: 2, difficulty: "normal", completed_at: acquiredAt, turns_taken: 9, damage_received: 25, highest_combo: 5, optional_objective_met: 0, score: 75, rank: "A", credits_awarded: 300, xp_awarded: 300 },
];
