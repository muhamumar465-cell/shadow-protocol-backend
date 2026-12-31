// Resolves Tutorial 0 stages, combat responses, and result formatting.
// Tutorial 0 resolves one action in memory. The gameplay service saves accepted turns.
import { tutorialContent } from "../../data/tutorialContent.js";
import { gameBalance } from "../../data/data.js";
import { calculateDamage, findEnemyTarget, gainCombo, generateFocus, hitEnemy, receiveDamage, recordSuccessfulDodge } from "./combatMechanics.js";
import { canUseFinisher, useFinisher } from "./combatActions.js";

// The same visible fields are returned for starts, accepted turns and rejected turns.
const tutorialStateResponse = (state, attemptId, attemptStatus) => {
  const player = state.player;
  const availableActions = [];

  if (state.stage === "briefing") availableActions.push("continue");
  else if (state.stage === "attack_practice") availableActions.push("attack");
  else if (state.stage === "dodge_practice") availableActions.push("dodge");
  else if (state.stage === "launcher_practice") availableActions.push("tether_launcher");
  else if (state.stage === "finisher_practice") {
    availableActions.push(canUseFinisher(player) ? "finisher" : "attack");
  } else if (state.stage === "final_fight") {
    availableActions.push("attack", "dodge");
    if (player.gadgets.tether_launcher.charges > 0) availableActions.push("tether_launcher");
    if (canUseFinisher(player)) availableActions.push("finisher");
  }

  return {
    mission_id: 0,
    attempt_status: attemptStatus,
    attempt_id: attemptId,
    stage: state.stage,
    prompt: state.prompt,
    turn_number: state.turnNumber,
    health: player.health,
    max_health: player.maxHealth,
    attack: player.attack,
    resistance: player.resistance,
    focus: player.focus,
    max_focus: player.maxFocus,
    combo: player.combo,
    highest_combo: state.highestCombo ?? 0,
    suit_code: player.suit.code,
    gadgets: { tether_launcher: { charges: player.gadgets.tether_launcher.charges } },
    enemies: state.enemies ?? [],
    strike_signalled: state.strikeSignalled ?? false,
    fight_turns: state.fightTurns ?? 0,
    available_actions: availableActions
  };
};

// Tutorial stage order
// Apply one Tutorial 0 action to the in-memory state and report any fight outcome.
export const resolveTutorialTurn = (state, action) => {
  const prompts = tutorialContent.prompts;
  const player = state.player;

  const invalidAction = { status: "invalid_action", feedback: state.prompt };
  let outcome = null;

  if (state.stage === "briefing") {
    if (action !== "continue") return invalidAction;
    state.stage = "attack_practice";
    state.enemies = [createTutorialEnemy(tutorialContent.practiceTarget)];
    state.prompt = prompts.attackPractice;
  } else if (state.stage === "attack_practice") {
    if (action !== "attack") return invalidAction;

    // Older attempts could already be in attack practice without a target.
    let target = findEnemyTarget(state.enemies ?? [], tutorialContent.practiceTarget.enemyId);
    if (!target) {
      target = createTutorialEnemy(tutorialContent.practiceTarget);
      state.enemies = [target];
    }
    hitEnemy(target, player.attack);

    // Signal the next practice action without running a full enemy turn.
    state.strikeSignalled = true;
    state.stage = "dodge_practice";
    state.prompt = prompts.dodgePractice;
  } else if (state.stage === "dodge_practice") {
    if (action !== "dodge") return invalidAction;
    state.strikeSignalled = false;
    state.stage = "launcher_practice";
    state.prompt = prompts.launcherPractice;
  } else if (state.stage === "launcher_practice") {
    if (action !== "tether_launcher") return invalidAction;

    const target = findEnemyTarget(state.enemies ?? [], tutorialContent.practiceTarget.enemyId);
    if (!target) return { status: "invalid_state" };

    const launcher = player.gadgets.tether_launcher;
    if (launcher.charges === 0) {
      return { status: "invalid_action", feedback: tutorialContent.feedback.noCharges };
    }

    launcher.charges -= 1;
    hitEnemy(target, tutorialContent.finalFight.launcherDamage);

    if (target.health > 0) {
      state.prompt = prompts.launcherPracticeAgain;
    } else {
      state.stage = "finisher_practice";
      state.enemies = [createTutorialEnemy(tutorialContent.finisherTarget)];
      state.prompt = prompts.finisherPractice;
    }
  } else if (state.stage === "finisher_practice") {
    const target = findEnemyTarget(state.enemies ?? [], tutorialContent.finisherTarget.enemyId);
    if (!target) return { status: "invalid_state" };

    if (canUseFinisher(player)) {
      if (action !== "finisher") return invalidAction;
      const result = useFinisher(player, target);
      if (result.status !== "action_applied") return result;
      gainCombo(state);
      startTutorialFight(state, player);
      state.prompt = prompts.finisherComplete + state.prompt;
    } else {
      if (action !== "attack") return invalidAction;
      hitEnemy(target, calculateDamage(player, player.attack));
      generateFocus(player, gameBalance.focus.attackGain);
      gainCombo(state);
      state.prompt = canUseFinisher(player) ? prompts.finisherReady : prompts.finisherPractice;
    }
  } else if (state.stage === "final_fight") {
    const combatTurn = resolveCombatTurn(state, action);
    if (combatTurn.status !== "action_applied") return combatTurn;
    outcome = combatTurn.outcome;
  } else {
    return invalidAction;
  }

  // Every accepted request advances the turn number. Only the final fight counts result turns.
  state.turnNumber += 1;
  return { status: "action_applied", state, outcome };
};

// Final fight combat turn
// Apply a training attack, dodge, gadget, or finisher, then resolve the shared enemy strike.
const resolveCombatTurn = (state, action) => {
  const player = state.player;
  const prompts = tutorialContent.prompts;
  const feedbackText = tutorialContent.feedback;
  const fight = tutorialContent.finalFight;
  // 1. Validate the encounter and select the first living enemy.
  const target = findEnemyTarget(state.enemies);
  if (!target) return { status: "invalid_state" };

  // 2. Apply the player action before enemies can respond.
  const isDodging = action === "dodge";
  let feedback;
  if (action === "attack") {
    const damage = calculateDamage(player, player.attack);
    hitEnemy(target, damage);
    generateFocus(player, gameBalance.focus.attackGain);
    gainCombo(state);
    feedback = `Basic attack deals ${damage} damage. `;
  } else if (action === "tether_launcher") {
    const launcher = player.gadgets.tether_launcher;
    if (launcher.charges === 0) {
      return { status: "invalid_action", feedback: feedbackText.noCharges };
    }
    launcher.charges -= 1;
    hitEnemy(target, fight.launcherDamage);
    gainCombo(state);
    feedback = feedbackText.launcher;
  } else if (isDodging) {
    feedback = feedbackText.dodge;
  } else if (action === "finisher") {
    const result = useFinisher(player, target);
    if (result.status !== "action_applied") return result;
    gainCombo(state);
    feedback = "Finisher deals 60 damage. ";
  } else {
    return { status: "invalid_action", feedback: feedbackText.invalidFightAction };
  }

  // 3. A defeated final enemy cannot respond.
  const remainingEnemy = findEnemyTarget(state.enemies);
  if (remainingEnemy) feedback += resolveEnemyResponses(state, isDodging);

  // 4. Count the accepted combat turn and check the outcome.
  state.fightTurns += 1;
  if (!remainingEnemy) return { status: "action_applied", outcome: "victory" };
  if (player.health === 0) return { status: "action_applied", outcome: "defeat" };

  state.prompt = feedback + (state.strikeSignalled ? prompts.incomingStrike : prompts.recoveringEnemies);
  return { status: "action_applied", outcome: null };
};

// Enemy responses
// Tutorial enemies share a strike signal and alternate striking with preparing.
const resolveEnemyResponses = (state, isDodging) => {
  if (!state.strikeSignalled) {
    state.strikeSignalled = true;
    return "";
  }

  state.strikeSignalled = false;
  if (isDodging) {
    recordSuccessfulDodge(state.player);
    return tutorialContent.feedback.strikeMissed;
  }

  receiveDamage(state, tutorialContent.finalFight.enemyStrikeDamage);
  return tutorialContent.feedback.strikeHit;
};

// Start each attempt with fresh enemies. Combat mutates these copies.
const startTutorialFight = (state, player) => {
  state.stage = "final_fight";
  player.health = player.maxHealth;
  const launcher = player.gadgets.tether_launcher;
  launcher.charges = launcher.maxCharges;
  state.enemies = tutorialContent.finalFight.enemies.map(createTutorialEnemy);
  state.strikeSignalled = true;
  state.fightTurns = 0;
  state.prompt = tutorialContent.prompts.finalFight;
};

// Each attempt gets a fresh copy so combat cannot change the catalogue.
const createTutorialEnemy = (definition) => ({
  ...definition,
  status: "active",
  statusTurnsRemaining: 0
});

// API responses
// Format the current tutorial state for start, pause, or resume.
export const tutorialAttemptResponse = (state, attemptId, attemptStatus) => {
  return tutorialStateResponse(state, attemptId, attemptStatus);
};

// Format an accepted Tutorial 0 turn using the same state fields as a start response.
export const tutorialActionResponse = (state, attemptId) => {
  return tutorialStateResponse(state, attemptId, "active");
};

// Show the saved scene and valid choices after a rejected Tutorial action.
// This only reads state; it does not advance the turn or change the attempt.
export const tutorialRecoveryResponse = (state, attemptId) => {
  return {
    ...tutorialStateResponse(state, attemptId, "active"),
    expected_turn_number: state.turnNumber
  };
};

// Result and first clear
// Read final fight counters for the tutorial result row.
export const getTutorialResult = (state) => ({
  turns_taken: state.fightTurns,
  damage_received: state.damageReceived ?? 0,
  highest_combo: state.highestCombo ?? 0,
  optional_objective_met: 0,
  score: null,
  rank: null
});

// Choose the tutorial result message for defeat, first clear, or replay.
const getTutorialResultPrompt = (outcome, firstClear) => {
  if (outcome === "defeat") return tutorialContent.prompts.defeat;
  if (firstClear) return tutorialContent.prompts.firstClear;
  return tutorialContent.prompts.replay;
};

// Return the final tutorial response with outcome and granted progress.
export const tutorialCompletionResponse = (state, attemptId, outcome, progress) => ({
  status: "action_applied",
  tutorial: {
    ...tutorialStateResponse(state, attemptId, "available"),
    stage: "result",
    outcome,
    prompt: getTutorialResultPrompt(outcome, progress.first_clear),
    available_actions: [],
    ...progress
  }
});
