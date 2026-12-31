// Provides shared enemy, damage, focus, combo, and recovery rules.
import { gameBalance } from "../../data/data.js";
import { hasCombatEffect } from "./combatEffects.js";

// Enemies, damage, focus and combo

// ENEMY SETUP AND TARGET SELECTION

// Returns a new enemy with health and damage adjusted for the mission difficulty.
// traits contains the encounter-specific fields supplied by the mission, such as attack signals.
export const createEnemy = (enemyId, enemyType, health, damage, difficulty, traits = {}) => {
  const difficultyModifiers = gameBalance.difficulty[difficulty];
  const maxHealth = Math.round(health * difficultyModifiers.enemyHealth);
  const scaledDamage = Math.round(damage * difficultyModifiers.enemyDamage);

  return {
    ...traits,
    enemyId,
    enemyType,
    health: maxHealth,
    maxHealth,
    damage: scaledDamage,
    status: "active",
    statusTurnsRemaining: 0,
    statusEffects: []
  };
};

// Returns a living enemy with the requested ID, or the first living enemy by default.
// Array.find returns undefined when no enemy matches. The returned enemy is part of the mission state.
export const findEnemyTarget = (enemies, targetId) => {
  if (targetId === undefined) {
    return enemies.find(enemy => enemy.health > 0);
  }

  return enemies.find(enemy => enemy.enemyId === targetId && enemy.health > 0);
};

// DAMAGE

// Returns the damage after applying the player's current combo multiplier.
// This is a calculation only. The caller applies the returned damage to the target.
export const calculateDamage = (player, damage) => {
  const comboMultipliers = gameBalance.comboDamageMultiplier;
  let damageMultiplier = comboMultipliers.below5;

  if (player.combo >= 10) {
    damageMultiplier = comboMultipliers.from10;
  } else if (player.combo >= 5) {
    damageMultiplier = comboMultipliers.from5;
  }

  return Math.round(damage * damageMultiplier);
};

// Changes the existing enemy's health and marks it defeated at zero HP. Returns nothing.
export const hitEnemy = (enemy, damage) => {
  enemy.health = Math.max(0, enemy.health - damage);
  if (enemy.health === 0) {
    enemy.status = "defeated";
  }
};

// Changes player health, combo and total damage received. Returns the actual damage.
// An active decoy redirects one attack and is then removed.
export const receiveDamage = (state, damage) => {
  const player = state.player;

  if (hasCombatEffect(player, "decoy")) {
    player.statusEffects = player.statusEffects.filter(effect => effect.code !== "decoy");
    return 0;
  }

  // For example, 15% resistance reduces a 20-damage strike to 17 damage.
  const damageAfterResistance = Math.round(damage * (1 - player.resistance));
  // Limit actual damage to the health the player has left.
  const damageReceived = Math.min(player.health, damageAfterResistance);

  player.health -= damageReceived;
  player.combo = gameBalance.starting.combo;
  // Track cumulative damage separately from current health for the mission result.
  // ?? 0 provides a zero counter when no previous damage was recorded.
  state.damageReceived = (state.damageReceived ?? 0) + damageReceived;

  return damageReceived;
};

// FOCUS, COMBO AND DODGE REWARDS

// Changes focus using the saved passive multiplier and Battle Instinct, if active.
// amount is the base focus gain; the final value is capped at maximum focus.
export const generateFocus = (player, amount) => {
  const suitMultiplier = hasCombatEffect(player, "battle_instinct") ? 2 : 1;
  const effectiveFocusGain = amount * player.focusGenerationMultiplier * suitMultiplier;
  player.focus = Math.min(player.maxFocus, player.focus + effectiveFocusGain);
};

// Increases combo for an eligible action and updates the attempt's highest combo.
// Store the peak separately so losing the current combo cannot lower the final result.
export const gainCombo = (state) => {
  const player = state.player;
  player.combo += player.comboGenerationMultiplier;
  state.highestCombo = Math.max(state.highestCombo ?? 0, player.combo);
};

// Records a confirmed dodge and grants focus. Counterattack checks this flag on the next action.
export const recordSuccessfulDodge = (player) => {
  player.successfulDodge = true;
  generateFocus(player, gameBalance.focus.dodgeGain);
};

// ENCOUNTER RECOVERY

// Applies Quick Recovery between encounters, capped at maximum health.
// healBetweenEncounters was calculated from the player's unlocked abilities at mission start.
export const applyEncounterRecovery = (player) => {
  player.health = Math.min(player.maxHealth, player.health + player.healBetweenEncounters);
};
