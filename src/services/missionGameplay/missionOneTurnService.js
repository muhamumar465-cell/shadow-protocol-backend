// Mission 1 state transitions run in memory. The gameplay and completion services handle persistence.
import { missionOneContent } from "../../data/missionOneContent.js";
import {
  createEnemy,
  findEnemyTarget,
  calculateDamage,
  hitEnemy,
  generateFocus,
  gainCombo,
  receiveDamage,
  recordSuccessfulDodge,
  applyEncounterRecovery
} from "./combatUtils.js";
import { useGadget, useAbility, useSuitAbility, useFinisher } from "./combatActions.js";
import { hasCombatEffect, addEffect, updateCombatEffects } from "./combatEffects.js";
import { gameBalance } from "../../data/data.js";
import { calculateMissionScore } from "../../utils/missionUtils.js";

const dialogueStages = [
  "opening_dialogue", "approach_dialogue", "first_roof_cleared",
  "relay_dialogue", "closing_dialogue"
];

// Back only revisits dialogue and arrival prompts. It never crosses a fight.
const canGoBack = (state) => {
  if (dialogueStages.includes(state.stage) && state.dialogueIndex > 0) return true;
  return ["awaiting_approach_arrival", "approach_dialogue", "awaiting_relay_arrival", "relay_dialogue"]
    .includes(state.stage);
};

const goBackInDialogue = (state) => {
  if (!canGoBack(state)) return false;

  const isDialogueStage = dialogueStages.includes(state.stage);
  if (isDialogueStage && state.dialogueIndex > 0) {
    state.dialogueIndex -= 1;
  } else if (state.stage === "awaiting_approach_arrival") {
    state.stage = "opening_dialogue";
    state.dialogueIndex = missionOneContent.events.opening.length - 1;
  } else if (state.stage === "approach_dialogue") {
    state.stage = "awaiting_approach_arrival";
    state.location = "starting_rooftop";
    state.dialogueIndex = 0;
  } else if (state.stage === "awaiting_relay_arrival") {
    state.stage = "first_roof_cleared";
    state.dialogueIndex = missionOneContent.events.firstRoofCleared.length - 1;
  } else if (state.stage === "relay_dialogue") {
    // The relay fight has not started, so its untouched setup can be created again on arrival.
    state.stage = "awaiting_relay_arrival";
    state.location = "approach_roof";
    state.enemies = [];
    delete state.jammerHealth;
    state.dialogueIndex = 0;
  }
  return true;
};

// These are actions the player can take from the saved state after a rejected request.
// The turn resolver still validates the chosen action and target.
export const getMission1AvailableActions = (state) => {
  if (dialogueStages.includes(state.stage)) {
    return canGoBack(state) ? ["continue", "back"] : ["continue"];
  }
  if (state.stage === "awaiting_approach_arrival") return ["arrive_approach_roof", "back"];
  if (state.stage === "awaiting_relay_arrival") return ["arrive_relay_roof", "back"];
  if (state.stage !== "approach_combat" && state.stage !== "relay_combat") return [];

  const player = state.player;
  if (hasCombatEffect(player, "stunned")) return ["wait"];

  const actions = [];
  if (state.stage === "relay_combat") {
    if (!state.objectives.jammerDestroyed) actions.push("attack_jammer");
    const technician = state.enemies.find(enemy => enemy.enemyId === "technician");
    if (technician && technician.health === 0 && !state.objectives.jammerDestroyed &&
        !state.objectives.tabletRecovered) {
      actions.push("recover_tablet");
    }
  }

  const livingEnemies = state.enemies.filter(enemy => enemy.health > 0);
  if (livingEnemies.length === 0) return actions;

  actions.push("attack", "dodge");
  if (player.focus >= gameBalance.focus.finisherCost &&
      player.combo >= gameBalance.focus.finisherMinCombo) {
    actions.push("finisher");
  }
  const suitEffect = player.suit.effectCode;
  if (player.suit.cooldownRemaining === 0 &&
      (suitEffect === "focus_generation_double_3" || suitEffect === "system_override")) {
    actions.push("suit_ability");
  }

  const canDisrupt = livingEnemies.some(enemy => enemy.disruptible &&
    !(enemy.controlImmunityTurnsRemaining > 0));
  const canRestrain = livingEnemies.some(enemy => enemy.restrainable &&
    !(enemy.controlImmunityTurnsRemaining > 0));
  for (const code of Object.keys(player.gadgets)) {
    const gadget = player.gadgets[code];
    if (gadget.charges <= 0 || gadget.cooldownRemaining > 0) continue;
    const effect = gadget.effectCodes[0];
    if (effect === "tether_damage_10" || effect === "anchor_damage_30_interrupt" ||
        (effect === "disrupt_1" && canDisrupt) ||
        (effect === "group_restrain_1" && canRestrain) ||
        (effect === "redirect_next_attack" && !gadget.effectCodes.includes("mirage_distraction_plus_1"))) {
      actions.push(code);
    }
  }

  const incomingAttack = livingEnemies.some(enemy => enemy.strikeSignalled && canEnemyAttack(enemy));
  for (const code of Object.keys(player.abilities)) {
    const ability = player.abilities[code];
    if (ability.type !== "active") continue;
    if (ability.effectCode === "swing_kick_25" || ability.effectCode === "power_strike_40" ||
        (ability.effectCode === "perfect_dodge_focus_15" && incomingAttack) ||
        (ability.effectCode === "counterattack_25" && player.successfulDodge)) {
      actions.push(code);
    }
  }
  return actions;
};

// Mission 1 stage order
// Dialogue and arrival actions move between stages. Only the rooftop stages run combat rules.
export const resolveMissionOneTurn = (state, action, difficulty, targetId) => {
  const scenes = missionOneContent.events;
  const events = [];
  let outcome = null;

  const isCombatStage = state.stage === "approach_combat" || state.stage === "relay_combat";
  if (targetId !== undefined && !isCombatStage) {
    return { status: "invalid_action", feedback: "Enemies can only be targeted during combat." };
  }

  const invalidAction = { status: "invalid_action", feedback: "Action is not available at this stage." };

  if (action === "back") {
    if (!goBackInDialogue(state)) return invalidAction;
  } else if (state.stage === "opening_dialogue") {
    if (action !== "continue") return invalidAction;
    state.dialogueIndex += 1;
    if (state.dialogueIndex >= scenes.opening.length) state.stage = "awaiting_approach_arrival";
  } else if (state.stage === "awaiting_approach_arrival") {
    if (action !== "arrive_approach_roof") return invalidAction;
    state.location = "approach_roof";
    state.stage = "approach_dialogue";
    // The traversal prompt was already shown before arrival.
    state.dialogueIndex = 1;
  } else if (state.stage === "approach_dialogue") {
    if (action !== "continue") return invalidAction;
    state.dialogueIndex += 1;
    if (state.dialogueIndex >= scenes.approachRoof.length) {
      state.stage = "approach_combat";
      state.enemies = [
        createRooftopEnemy("raider_1", "Raider", 45, 10, difficulty),
        createRooftopEnemy("raider_2", "Raider", 45, 10, difficulty)
      ];
    }
  } else if (state.stage === "approach_combat" || state.stage === "relay_combat") {
    // The combat resolver also decides when the rooftop advances to its next stage.
    const combatTurn = resolveCombatTurn(state, action, targetId, events);
    if (combatTurn.status !== "action_applied") return combatTurn;
    outcome = combatTurn.outcome;
  } else if (state.stage === "first_roof_cleared") {
    if (action !== "continue") return invalidAction;
    state.dialogueIndex += 1;
    if (state.dialogueIndex >= scenes.firstRoofCleared.length) state.stage = "awaiting_relay_arrival";
  } else if (state.stage === "awaiting_relay_arrival") {
    if (action !== "arrive_relay_roof") return invalidAction;
    state.location = "antenna_roof";
    state.jammerHealth = 75;
    state.enemies = [
      createRooftopEnemy("technician", "Technician", 40, 8, difficulty),
      createRooftopEnemy("armoured_guard", "Armoured Guard", 80, 20, difficulty, true)
    ];
    state.stage = "relay_dialogue";
    state.dialogueIndex = 0;
  } else if (state.stage === "relay_dialogue") {
    if (action !== "continue") return invalidAction;
    state.dialogueIndex += 1;
    if (state.dialogueIndex >= scenes.relayRoofArrival.length) state.stage = "relay_combat";
  } else if (state.stage === "closing_dialogue") {
    if (action !== "continue") return invalidAction;
    const { approachRoofCleared, antennaRoofCleared, jammerDestroyed } = state.objectives;
    if (!approachRoofCleared || !antennaRoofCleared || !jammerDestroyed) {
      return { status: "invalid_state" };
    }

    state.dialogueIndex += 1;
    if (state.dialogueIndex >= getClosingEvents(state).length) {
      state.stage = "result";
      outcome = "victory";
    }
  } else {
    return invalidAction;
  }

  // Every accepted request advances turnNumber. Only combat advances fightTurns.
  state.turnNumber += 1;
  return { status: "action_applied", state, outcome, events, wasCombatAction: isCombatStage };
};

// Rooftop combat turn

// Resolves a combat turn on either rooftop.
// Changes the loaded mission state and adds dialogue cues to events.
// Returns an action status and, when applicable, the defeat outcome.
const resolveCombatTurn = (state, action, targetId, events) => {
  const player = state.player;
  const isRelayCombat = state.stage === "relay_combat";
  const target = findEnemyTarget(state.enemies, targetId);
  const technician = isRelayCombat
    ? state.enemies.find(enemy => enemy.enemyId === "technician")
    : null;

  // 1. Validate the encounter and selected target.
  if (player.health <= 0 || (!isRelayCombat && !target) || (isRelayCombat && !technician)) {
    return { status: "invalid_state" };
  }

  if (targetId !== undefined && !target) {
    return { status: "invalid_action", feedback: "The selected enemy is unavailable." };
  }

  // Remember the conditions before the player acts so we can detect damage or an interrupted strike.
  const incomingAttack = state.enemies.some(enemy => enemy.strikeSignalled && canEnemyAttack(enemy));
  const targetHealthBefore = target ? target.health : null;
  const technicianWasAlive = isRelayCombat && technician.health > 0;
  const technicianWasCharging = technicianWasAlive &&
    !state.objectives.jammerDestroyed &&
    technician.strikeSignalled &&
    canEnemyAttack(technician);

  let isDodging = false;
  let result = { status: "action_applied" };
  let outcome = null;

  // 2. Resolve the player's action.
  // Stun forces the player to wait for one turn. Waiting still allows enemies to respond.
  if (hasCombatEffect(player, "stunned")) {
    if (action !== "wait") {
      return {
        status: "invalid_action",
        feedback: "Strider is stunned. Wait one turn"
      };
    }
  } else if (isRelayCombat && action === "attack_jammer") {
    result = attackJammer(state, events);
  } else if (isRelayCombat && action === "recover_tablet") {
    result = recoverTablet(state, technician, events);
  } else if (!target) {
    // The objective actions above are allowed even when both enemies are already defeated.
    return { status: "invalid_action", feedback: "No enemy to target." };
  } else if (action === "attack") {
    const damage = calculateDamage(player, player.attack);
    hitEnemy(target, damage);
    generateFocus(player, gameBalance.focus.attackGain);
  } else if (action === "dodge") {
    isDodging = true;
  } else if (action === "finisher") {
    result = useFinisher(player, target);
  } else if (action === "suit_ability") {
    result = useSuitAbility(player);
  } else if (Object.hasOwn(player.gadgets, action)) {
    // Gadgets and active abilities are identified by their codes in the saved loadout.
    result = useGadget(state, action, target);
  } else if (Object.hasOwn(player.abilities, action)) {
    result = useAbility(player, action, target, incomingAttack);
    // Perfect Dodge uses the same enemy response logic as a normal dodge.
    isDodging = result.dodging === true;
  } else {
    return { status: "invalid_action", feedback: "Action is not available at this stage." };
  }

  // If a combat utility rejects the action, stop before enemies respond or timers advance.
  if (result.status !== "action_applied") {
    return result;
  }

  // 3. Award combo once if the selected enemy lost health, then check technician dialogue.
  if (target && target.health < targetHealthBefore) {
    gainCombo(state);
  }

  if (technicianWasAlive && technician.health === 0 && !state.objectives.jammerDestroyed) {
    events.push(...missionOneContent.events.technicianDefeatedJammerLive);
  } else if (technicianWasCharging && technician.health > 0 && !state.objectives.jammerDestroyed) {
    // Anchor Shot clears the pending strike; restraint and disruption prevent the attack.
    const chargingInterrupted = !technician.strikeSignalled || !canEnemyAttack(technician);

    if (chargingInterrupted && !technician.interruptionDialogueShown) {
      events.push(...missionOneContent.events.technicianInterrupted);
      technician.interruptionDialogueShown = true;
    }
  }

  // 4. Let surviving enemies respond, including during jammer and tablet actions.
  const playerStunned = resolveEnemyResponses(state, isDodging, events);

  // 5. Count the combat turn and update equipment cooldowns, recharge and effects.
  state.fightTurns = (state.fightTurns ?? 0) + 1;
  updateCombatEffects(state, action);

  // Apply the new stun after effects expire so it lasts until the player's next turn.
  if (playerStunned) {
    addEffect(player, "stunned", 1);
    // Stun still applies when the optional spoken cue is absent from the content.
    const stunDialogue = missionOneContent.events.playerStunned;
    if (stunDialogue) {
      events.push(...stunDialogue);
    }
  }

  // 6. Check for defeat, the first checkpoint or completion of the relay objectives.
  const remainingEnemy = findEnemyTarget(state.enemies);
  if (player.health <= 0) {
    outcome = "defeat";
  } else if (!remainingEnemy && !isRelayCombat) {
    state.objectives.approachRoofCleared = true;
    applyEncounterRecovery(player);
    state.stage = "first_roof_cleared";
    state.checkpointNumber = 1;
    state.dialogueIndex = 0;
  } else if (!remainingEnemy && isRelayCombat) {
    state.objectives.antennaRoofCleared = true;

    // Keep the relay encounter active if the jammer still needs to be destroyed.
    if (state.objectives.approachRoofCleared && state.objectives.jammerDestroyed) {
      state.stage = "closing_dialogue";
      state.dialogueIndex = 0;
    }
  }

  return { status: "action_applied", outcome };
};

// Enemy responses

// A living enemy can respond unless an active control effect prevents its attack.
const canEnemyAttack = (enemy) => {
  return enemy.health > 0 && !hasCombatEffect(enemy, "restrained") && !hasCombatEffect(enemy, "disrupted");
};

// Resolves every enemy's response after the player acts.
// Changes health, attack signals and dodge focus. Returns whether the technician triggered a stun.
const resolveEnemyResponses = (state, isDodging, events) => {
  const player = state.player;
  let dodgedAttack = false;
  let playerStunned = false;

  // The previous turn's dodge opportunity has now been used or lost.
  player.successfulDodge = false;

  // Every living enemy can respond, including enemies the player did not target.
  for (const enemy of state.enemies) {
    if (player.health <= 0) {
      break;
    }

    // Dead or controlled enemies cannot attack or keep a pending strike.
    if (!canEnemyAttack(enemy)) {
      enemy.strikeSignalled = false;
      continue;
    }

    const technicianWithLiveJammer =
      enemy.enemyId === "technician" && !state.objectives.jammerDestroyed;

    // An enemy either executes its previously signalled strike or prepares its next one.
    if (enemy.strikeSignalled) {
      if (isDodging) {
        dodgedAttack = true;
      } else {
        const damageReceived = receiveDamage(state, enemy.damage);

        // The technician only stuns when the jammer is online and damage actually lands.
        if (technicianWithLiveJammer && damageReceived > 0) {
          playerStunned = true;
        }
      }

      enemy.strikeSignalled = false;
    } else {
      enemy.strikeSignalled = true;

      // Play this line whenever the technician prepares a strike while the jammer is live.
      if (technicianWithLiveJammer) {
        events.push(...missionOneContent.events.technicianCharging);
      }
    }
  }

  // A single dodge can avoid several strikes, but only grants focus once.
  if (dodgedAttack) {
    recordSuccessfulDodge(player);
  }

  return playerStunned;
};

// Relay objectives

// Damage the jammer, then update the objective and emit dialogue if its health reaches zero.
// Changes the mission state and events array. Returns a combat action status.
const attackJammer = (state, events) => {
  if (state.objectives.jammerDestroyed) {
    return { status: "invalid_action" };
  }

  const player = state.player;
  const damage = calculateDamage(player, player.attack);
  state.jammerHealth = Math.max(0, state.jammerHealth - damage);

  // Destroying the jammer permanently disables its stun and wipes an unclaimed tablet.
  if (state.jammerHealth === 0) {
    state.objectives.jammerDestroyed = true;

    if (!state.objectives.tabletRecovered) {
      events.push(...missionOneContent.events.jammerDestroyedTabletUnavailable);
    }

    // Show the rescue dialogue immediately. Include the prompt if enemies remain.
    const remainingEnemy = findEnemyTarget(state.enemies);
    for (const event of missionOneContent.events.jammerShutdown) {
      if (event.condition !== "fight_still_running" || remainingEnemy) {
        events.push(event);
      }
    }
  }

  return { status: "action_applied" };
};

// Recover the optional tablet objective and add its dialogue to the current turn's events.
// Returns an action status after checking the technician and jammer conditions.
const recoverTablet = (state, technician, events) => {
  // The technician must be defeated, and the jammer must still be online.
  if (technician.health > 0 || state.objectives.jammerDestroyed || state.objectives.tabletRecovered) {
    return { status: "invalid_action" };
  }

  state.objectives.tabletRecovered = true;
  events.push(...missionOneContent.events.tabletRecovered);
  return { status: "action_applied" };
};

// The armoured guard is the only rooftop enemy with control resistance.
const createRooftopEnemy = (id, type, health, damage, difficulty, controlResistant = false) => {
  return createEnemy(id, type, health, damage, difficulty, {
    interruptible: true,
    disruptible: true,
    restrainable: true,
    controlResistant,
    strikeSignalled: false
  });
};

// API responses

// Formats a newly started or restored mission attempt.
export const mission1AttemptResponse = (state, attemptId, attemptStatus) => ({
  mission_id: 1,
  attempt_status: attemptStatus,
  attempt_id: attemptId,
  stage: state.stage,
  turn_number: state.turnNumber,
  state,
  event: currentMission1Event(state),
  briefing: missionOneContent.briefing,
  objectives: missionOneContent.objectives
});

// Read the returned state only. Dead enemies cannot be incoming threats.
export const mission1CombatSummary = (state) => ({
  incomingStrikes: state.enemies
    .filter(enemy => enemy.health > 0 && enemy.strikeSignalled === true)
    .map(enemy => enemy.enemyId)
});

// event is the current scripted line; events contains dialogue cues from this action.
// combatSummary describes the enemy signals after combat has resolved.
export const mission1ActionResponse = (state, attemptId, events = [], wasCombatAction = false) => {
  const response = {
    mission_id: 1,
    attempt_id: attemptId,
    stage: state.stage,
    turn_number: state.turnNumber,
    state,
    event: currentMission1Event(state),
    events
  };

  if (wasCombatAction) {
    response.combatSummary = mission1CombatSummary(state);
  }

  return response;
};

// A rejected action has not been saved. Return the persisted turn and full state so
// the client can render the same scene and let the player retry it.
export const mission1RecoveryResponse = (state, attemptId) => ({
  ...mission1AttemptResponse(state, attemptId, "active"),
  expected_turn_number: state.turnNumber,
  available_actions: getMission1AvailableActions(state),
  target_ids: state.enemies.filter(enemy => enemy.health > 0).map(enemy => enemy.enemyId)
});

// Dialogue for the current stage

// The closing scene only includes the dialogue for the tablet outcome of this attempt.
const getClosingEvents = (state) => {
  return missionOneContent.events.closing.filter(event => {
    if (event.condition === "tablet_recovered") return state.objectives.tabletRecovered;
    if (event.condition === "tablet_not_recovered") return !state.objectives.tabletRecovered;
    return true;
  });
};

// Returns the current scripted event based on the stage and dialogue index.
const currentMission1Event = (state) => {
  // dialogueIndex selects one event from the current scene. Each continue action advances it.
  if (state.stage === "opening_dialogue") {
    return missionOneContent.events.opening[state.dialogueIndex] ?? null;
  }
  if (state.stage === "awaiting_approach_arrival") {
    return missionOneContent.events.approachRoof[0];
  }
  if (state.stage === "approach_dialogue") {
    return missionOneContent.events.approachRoof[state.dialogueIndex] ?? null;
  }
  if (state.stage === "first_roof_cleared") {
    return missionOneContent.events.firstRoofCleared[state.dialogueIndex] ?? null;
  }
  if (state.stage === "awaiting_relay_arrival") {
    const events = missionOneContent.events.firstRoofCleared;
    return events[events.length - 1];
  }
  if (state.stage === "relay_dialogue") {
    return missionOneContent.events.relayRoofArrival[state.dialogueIndex] ?? null;
  }
  if (state.stage === "closing_dialogue") {
    return getClosingEvents(state)[state.dialogueIndex] ?? null;
  }
  return null;
};

// Result and first clear

// The gameplay service uses these values to grant the first-clear achievement and mission unlock.
export const mission1FirstClear = { achievementCode: "city_protector", nextMissionId: 2 };

// Convert the final attempt state into the fields stored in mission_results.
export const getMission1Result = (state) => {
  const turnsTaken = state.fightTurns ?? 0;
  const damageReceived = state.damageReceived ?? 0;
  const optionalObjectiveMet = state.objectives.tabletRecovered;
  const { score, rank } = calculateMissionScore(
    damageReceived, state.player.maxHealth, turnsTaken,
    gameBalance.score.targetTurnsByMission[1], optionalObjectiveMet
  );

  return {
    turns_taken: turnsTaken,
    damage_received: damageReceived,
    highest_combo: state.highestCombo ?? 0,
    optional_objective_met: optionalObjectiveMet ? 1 : 0,
    score,
    rank
  };
};

// The result is returned only after the shared completion transaction succeeds.
export const mission1CompletionResponse = (state, attemptId, outcome, progress, result) => ({
  status: "mission_completed",
  mission: {
    mission_id: 1,
    attempt_id: attemptId,
    stage: "result",
    outcome,
    turn_number: state.turnNumber,
    health: state.player.health,
    objectives: state.objectives,
    ...result,
    ...progress
  }
});
