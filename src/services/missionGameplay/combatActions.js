// Applies player combat actions and checks their requirements.
import { gameBalance } from "../../data/data.js";
import { hitEnemy } from "./combatMechanics.js";
import { addEffect } from "./combatEffects.js";

// PRIVATE HELPERS

// Standard action results returned to the mission resolver.
const invalidAction = (feedback) => ({ status: "invalid_action", feedback });
const actionApplied = () => ({ status: "action_applied" });

// Read-only checks for the action list. Finisher and gadget activation use the
// same requirements before changing state; unsupported suit effects stay hidden.
export const canUseFinisher = (player) => {
  return player.focus >= gameBalance.focus.finisherCost &&
    player.combo >= gameBalance.focus.finisherMinCombo;
};

// Read the saved gadget charges and cooldown to decide whether it can activate now.
export const canUseGadget = (gadget) => {
  if (gadget.charges <= 0) return false;
  if (gadget.cooldownRemaining > 0) return false;
  return true;
};

// Return true only for a ready suit ability whose effect is currently implemented.
export const canUseSuitAbility = (suit) => {
  if (suit.cooldownRemaining !== 0) return false;
  return suit.effectCode === "focus_generation_double_3" || suit.effectCode === "system_override";
};

// Applies the gadget's saved base effect and upgrades to its target(s).
// Changes enemy/player state and returns an action result. useGadget handles the resource cost.
const applyGadgetEffect = (state, gadget, target) => {
  // The first code identifies the base gadget. Later codes represent purchased upgrades.
  const effectCodes = gadget.effectCodes;
  const baseEffectCode = effectCodes[0];
  const hasLivingTarget = target && target.health > 0;

  if (baseEffectCode === "tether_damage_10") {
    if (!hasLivingTarget) {
      return invalidAction("No enemy to target.");
    }

    // Upgrade increases the Tether Launcher's fixed damage from 10 to 15.
    const damage = effectCodes.includes("tether_damage_plus_5") ? 15 : 10;
    hitEnemy(target, damage);

  } else if (baseEffectCode === "anchor_damage_30_interrupt") {
    if (!hasLivingTarget) {
      return invalidAction("No enemy to target.");
    }

    const damage = effectCodes.includes("anchor_damage_plus_10") ? 40 : 30;
    hitEnemy(target, damage);

    // Damage always applies; interruption depends on the target's traits and immunity.
    // Clearing strikeSignalled cancels the enemy's pending attack in the mission's response loop.
    const targetIsImmune = target.controlImmunityTurnsRemaining > 0;
    const interruptsResistantEnemies = effectCodes.includes("anchor_resistant_interrupt");

    if (target.interruptible && !targetIsImmune) {
      if (!target.controlResistant || interruptsResistantEnemies) {
        target.strikeSignalled = false;
      }
    }

  } else if (baseEffectCode === "disrupt_1") {
    if (!hasLivingTarget || !target.disruptible || target.controlImmunityTurnsRemaining > 0) {
      return invalidAction("Target cannot be disrupted.");
    }

    // A disrupted enemy cannot respond until the effect expires during turn updates.
    const disruptionTurns = effectCodes.includes("arc_disruption_plus_1") ? 2 : 1;
    addEffect(target, "disrupted", disruptionTurns);

  } else if (baseEffectCode === "pulse_damage_20_guard_break") {
    // Pending: the base vulnerability duration and damage rule are unspecified.
    return { status: "not_implemented" };

  } else if (baseEffectCode === "group_restrain_1") {
    // Snare Charge affects every eligible living enemy. Collect targets before applying the effect.
    const restrainableEnemies = [];

    for (const enemy of state.enemies) {
      const enemyIsImmune = enemy.controlImmunityTurnsRemaining > 0;

      if (enemy.health > 0 && enemy.restrainable && !enemyIsImmune) {
        restrainableEnemies.push(enemy);
      }
    }

    if (restrainableEnemies.length === 0) {
      return invalidAction("No enemy can be restrained.");
    }

    const restraintTurns = effectCodes.includes("snare_restrain_plus_1") ? 2 : 1;
    for (const enemy of restrainableEnemies) {
      addEffect(enemy, "restrained", restraintTurns);
    }

  } else if (baseEffectCode === "redirect_next_attack") {
    // Pending: the upgraded distraction duration needs an approved rule.
    if (effectCodes.includes("mirage_distraction_plus_1")) {
      return { status: "not_implemented" };
    }
    // Null duration keeps this decoy active until receiveDamage consumes it on the next hit.
    addEffect(state.player, "decoy", null);

  } else {
    return invalidAction("Unknown gadget effect.");
  }

  return actionApplied();
};

// FINISHER AND ACTIVE SKILL TREE ABILITIES

// Uses focus and damages the target when the finisher requirements are met.
// Changes player focus and enemy health on success, then returns an action result.
export const useFinisher = (player, target) => {
  if (!target || target.health <= 0) {
    return invalidAction("No enemy to target.");
  }

  // Both requirements must pass before spending focus or applying damage.
  if (!canUseFinisher(player)) {
    return invalidAction("Finisher requirements are not met.");
  }

  player.focus -= gameBalance.focus.finisherCost;
  hitEnemy(target, gameBalance.focus.finisherDamage);
  return actionApplied();
};

// Activates an unlocked active skill. Changes the target's health if applicable.
// Perfect Dodge returns dodging: true for the mission's enemy response logic.
export const useAbility = (player, abilityCode, target, incomingAttack = false) => {
  // Object.hasOwn checks that the ability code belongs to the saved loadout.
  if (!Object.hasOwn(player.abilities, abilityCode)) {
    return invalidAction("Ability is not unlocked or active.");
  }

  const ability = player.abilities[abilityCode];

  // Passive skills are already applied through the loadout or other combat rules.
  if (ability.type !== "active") {
    return invalidAction("Ability is not unlocked or active.");
  }
  if (!target || target.health <= 0) {
    return invalidAction("No enemy to target.");
  }

  // Select the effect from the saved ability definition.
  if (ability.effectCode === "swing_kick_25") {
    hitEnemy(target, 25);
  } else if (ability.effectCode === "power_strike_40") {
    hitEnemy(target, 40);
  } else if (ability.effectCode === "perfect_dodge_focus_15") {
    if (!incomingAttack) {
      return invalidAction("No incoming attack to dodge.");
    }
    // The resolver confirms a successful dodge when an enemy actually attempts its strike.
    return { status: "action_applied", dodging: true };
  } else if (ability.effectCode === "counterattack_25") {
    // Counterattack requires a dodge confirmed during the previous combat turn.
    if (!player.successfulDodge) {
      return invalidAction("Counterattack requires a successful dodge.");
    }
    hitEnemy(target, 25);
  } else {
    return invalidAction("Unknown ability effect.");
  }

  // Damaging abilities consume the previous dodge opportunity.
  player.successfulDodge = false;
  return actionApplied();
};

// GADGET ACTIVATION

// Validates ownership, charges and cooldown before applying a gadget effect.
// Changes charges and cooldown only when the effect succeeds. Returns the action result.
export const useGadget = (state, gadgetCode, target) => {
  // 1. Confirm the gadget belongs to the player's saved loadout.
  const player = state.player;
  if (!Object.hasOwn(player.gadgets, gadgetCode)) {
    return invalidAction("Gadget is not owned.");
  }

  const gadget = player.gadgets[gadgetCode];

  // 2. A gadget needs at least one charge and a finished cooldown.
  if (!canUseGadget(gadget)) {
    return invalidAction("Gadget unavailable.");
  }

  // 3. Apply the effect. If it fails validation, return before spending a charge.
  const result = applyGadgetEffect(state, gadget, target);
  if (result.status !== "action_applied") {
    return result;
  }

  // 4. Spend one charge and start the cooldown. combatEffects handles future turn updates.
  gadget.charges -= 1;
  gadget.cooldownRemaining = gadget.cooldownTurns;

  return result;
};

// SUIT SPECIAL ABILITY

// Activates the equipped suit's saved effect. Starts its cooldown on success.
// Changes the player or gadget state and returns an action result.
export const useSuitAbility = (player) => {
  const suit = player.suit;

  if (suit.cooldownRemaining > 0) {
    return invalidAction("Suit ability is cooling down.");
  }

  // Only the suit that was equipped at mission start can provide a special ability.
  if (suit.effectCode === "focus_generation_double_3") {
    // generateFocus checks this timed effect when the player earns focus.
    addEffect(player, "battle_instinct", 3);
  } else if (suit.effectCode === "kinetic_shield_2") {
    // Pending: the fraction of prevented damage converted to focus is unspecified.
    return { status: "not_implemented" };
  } else if (suit.effectCode === "system_override") {
    // Restore one charge per special gadget and reduce all gadget cooldowns by two.
    for (const gadgetCode of Object.keys(player.gadgets)) {
      const gadget = player.gadgets[gadgetCode];

      if (gadgetCode !== "tether_launcher") {
        gadget.charges = Math.min(gadget.maxCharges, gadget.charges + 1);
      }

      gadget.cooldownRemaining = Math.max(0, gadget.cooldownRemaining - 2);
    }
  } else {
    return invalidAction("Unknown suit ability.");
  }

  suit.cooldownRemaining = suit.cooldownTurns;
  return actionApplied();
};
