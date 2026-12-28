// Tutorial 0 resolves one action in memory. The gameplay service saves accepted turns.
import { tutorialContent } from "../../data/tutorialContent.js";
import { getTutorialPlayerState } from "../../utils/missionUtils.js";
import { findEnemyTarget, hitEnemy } from "./combatUtils.js";

// Tutorial stage order
export const resolveTutorialTurn = (state, action) => {
  const prompts = tutorialContent.prompts;
  const player = getTutorialPlayerState(state);
  state.player = player;

  // Convert older saved attempts to the current player shape.
  delete state.health;
  delete state.suitCode;
  delete state.gadgets;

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
    startTutorialFight(state, player);
  } else if (state.stage === "final_fight") {
    const combatTurn = resolveCombatTurn(state, action);
    if (combatTurn.status !== "action_applied") return combatTurn;
    outcome = combatTurn.outcome;
  } else {
    return invalidAction;
  }

  // Every accepted request counts as a turn. Only the final fight counts combat turns.
  state.turnNumber += 1;
  return { status: "action_applied", state, outcome };
};

// Final fight combat turn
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
    hitEnemy(target, player.attack);
    feedback = feedbackText.attack;
  } else if (action === "tether_launcher") {
    const launcher = player.gadgets.tether_launcher;
    if (launcher.charges === 0) {
      return { status: "invalid_action", feedback: feedbackText.noCharges };
    }
    launcher.charges -= 1;
    hitEnemy(target, fight.launcherDamage);
    feedback = feedbackText.launcher;
  } else if (isDodging) {
    feedback = feedbackText.dodge;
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
  if (isDodging) return tutorialContent.feedback.strikeMissed;

  const player = state.player;
  player.health = Math.max(0, player.health - tutorialContent.finalFight.enemyStrikeDamage);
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
export const tutorialAttemptResponse = (state, attemptId, attemptStatus) => {
  const player = getTutorialPlayerState(state);
  return {
    mission_id: 0,
    attempt_status: attemptStatus,
    attempt_id: attemptId,
    stage: state.stage,
    prompt: state.prompt,
    turn_number: state.turnNumber,
    health: player.health,
    suit_code: player.suit.code,
    gadgets: { tether_launcher: { charges: player.gadgets.tether_launcher.charges } }
  };
};

export const tutorialActionResponse = (state, attemptId) => ({
  attempt_id: attemptId,
  stage: state.stage,
  prompt: state.prompt,
  turn_number: state.turnNumber,
  health: state.player.health,
  gadgets: { tether_launcher: { charges: state.player.gadgets.tether_launcher.charges } },
  enemies: state.enemies,
  strike_signalled: state.strikeSignalled
});

// Result and first clear
export const getTutorialResult = (state) => ({
  turns_taken: state.fightTurns,
  damage_received: state.player.maxHealth - state.player.health,
  highest_combo: 0,
  optional_objective_met: 0,
  score: null,
  rank: null
});

const getTutorialResultPrompt = (outcome, firstClear) => {
  if (outcome === "defeat") return tutorialContent.prompts.defeat;
  if (firstClear) return tutorialContent.prompts.firstClear;
  return tutorialContent.prompts.replay;
};

export const tutorialCompletionResponse = (state, attemptId, outcome, progress) => ({
  status: "action_applied",
  tutorial: {
    attempt_id: attemptId,
    stage: "result",
    outcome,
    prompt: getTutorialResultPrompt(outcome, progress.first_clear),
    turn_number: state.turnNumber,
    health: state.player.health,
    ...progress
  }
});

export const tutorialFirstClear = { achievementCode: "first_steps", nextMissionId: 1 };
