// Updates combat status effects, cooldowns, and gadget recharge.
// Status effects are stored as { code, turnsRemaining } on a player or enemy.

// PRIVATE EFFECT AND RECHARGE HELPERS

// Changes effect durations and removes expired effects. A skipped effect keeps its duration.
const expireEffects = (entity, skippedEffectCode) => {
  const remainingEffects = [];
  const statusEffects = entity.statusEffects ?? [];

  for (const effect of statusEffects) {
    // A null duration is consumed by an event. A skipped effect keeps its full duration this turn.
    if (effect.turnsRemaining === null || effect.code === skippedEffectCode) {
      remainingEffects.push(effect);
      continue;
    }

    effect.turnsRemaining -= 1;

    // Keep only timed effects that still have turns left.
    if (effect.turnsRemaining > 0) {
      remainingEffects.push(effect);
    }
  }

  entity.statusEffects = remainingEffects;
};

// GADGET RECHARGE

// Changes the gadget's recharge progress and restores a charge when its interval is reached.
// This runs independently of the cooldown. A partially depleted gadget can begin recharging.
const rechargeGadget = (gadget, rechargeBlocked) => {
  if (gadget.charges >= gadget.maxCharges) {
    gadget.rechargeProgress = 0;
    return;
  }

  // Special gadgets without a recharge interval cannot regenerate naturally.
  if (gadget.rechargeTurns === null || rechargeBlocked) return;

  // Count accepted combat turns towards recovering one charge.
  gadget.rechargeProgress += 1;

  if (gadget.rechargeProgress >= gadget.rechargeTurns) {
    gadget.charges += 1;
    gadget.rechargeProgress = 0;
  }
};

// STATUS EFFECT FUNCTIONS

// Returns true when the player or enemy has the requested effect. Reads state only.
export const hasCombatEffect = (entity, effectCode) => {
  const statusEffects = entity.statusEffects ?? [];

  for (const effect of statusEffects) {
    if (effect.code === effectCode) {
      return true;
    }
  }

  return false;
};

// Changes the entity's effects. Replace the same effect so it cannot stack.
// A null duration means the effect lasts until an event, such as a decoy redirect.
// Returns nothing. The new array is saved on the existing entity.
export const addEffect = (entity, effectCode, turnsRemaining) => {
  const statusEffects = entity.statusEffects ?? [];

  // Filter out an existing copy of this effect, then add the new duration.
  const otherEffects = statusEffects.filter(effect => effect.code !== effectCode);
  entity.statusEffects = otherEffects;
  entity.statusEffects.push({ code: effectCode, turnsRemaining });
};

// END-OF-TURN UPDATES

// Changes cooldowns, recharge progress and effect durations once per accepted combat turn.
// Call after the enemy response. The action is the code the player just used.
// Returns nothing. All changes are applied to the mission's existing state.
export const updateCombatEffects = (state, action) => {
  const player = state.player;

  // 1. Tick down the suit cooldown. A suit just activated keeps its full cooldown.
  if (action !== "suit_ability") {
    player.suit.cooldownRemaining = Math.max(0, player.suit.cooldownRemaining - 1);
  }

  // 2. Tick down every gadget's cooldown and recharge partially depleted gadgets.
  const rechargeBlocked = hasCombatEffect(player, "recharge_blocked");

  // Object.keys returns the owned gadget codes, such as tether_launcher and anchor_shot.
  for (const gadgetCode of Object.keys(player.gadgets)) {
    const gadget = player.gadgets[gadgetCode];

    // The gadget that was just used retains its full cooldown; other gadgets count down.
    if (action !== gadgetCode) {
      gadget.cooldownRemaining = Math.max(0, gadget.cooldownRemaining - 1);
    }

    // Recharge counts the current turn even if the gadget was just used.
    rechargeGadget(gadget, rechargeBlocked);
  }

  // 3. Expire player and enemy status effects after resolving attacks.
  // Battle Instinct lasts three turns after activation. Enemy control effects
  // include the enemy response on the turn the gadget was activated.
  const skippedEffectCode = action === "suit_ability" ? "battle_instinct" : undefined;
  expireEffects(player, skippedEffectCode);

  // Enemy effects are saved on each individual enemy, so tick them down separately.
  for (const enemy of state.enemies) {
    expireEffects(enemy);
  }
};
