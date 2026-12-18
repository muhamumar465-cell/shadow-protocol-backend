import { getTutorialPlayerState } from "../utils/missionStateUtils.js";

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

export const getTutorialResult = (state) => ({
  turns_taken: state.fightTurns,
  damage_received: state.player.maxHealth - state.player.health,
  highest_combo: 0,
  optional_objective_met: 0,
  score: null,
  rank: null
});

export const getTutorialResultPrompt = (outcome, firstClear) => {
  if (outcome === "defeat") return "You were defeated. Start Tutorial 0 again to retry.";
  if (firstClear) return "Tutorial complete! You earned your first-clear rewards. Explore the hub before Mission 1.";
  return "Tutorial replay complete. Replays award no credits or XP.";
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

export const resolveTutorialTurn = (state, action) => {
  // The caller supplies the game state it just loaded for this turn.
  const player = getTutorialPlayerState(state);
  state.player = player;
  // Convert legacy saves to the same shape as new tutorial attempts.
  delete state.health;
  delete state.suitCode;
  delete state.gadgets;
  let outcome = null;
  if (state.stage === "briefing" && action === "continue") {
    state.stage = "attack_practice";
    state.prompt = "Use a basic attack to hit the target.";
    state.turnNumber += 1;
  } else if (state.stage === "attack_practice" && action === "attack") {
    state.stage = "dodge_practice";
    state.prompt = "The enemy raises its arm. A strike is coming on your next action. Dodge now.";
    state.turnNumber += 1;
  } else if (state.stage === "dodge_practice" && action === "dodge") {
    state.stage = "launcher_practice";
    state.prompt = "Good dodge! Now use the Tether Launcher on the practice target.";
    state.turnNumber += 1;
  } else if (state.stage === "launcher_practice" && action === "tether_launcher") {
    state.stage = "final_fight";
    player.health = player.maxHealth;
    player.gadgets.tether_launcher.charges = player.gadgets.tether_launcher.maxCharges;
    state.enemies = [];
    for (let number = 1; number <= 4; number += 1) {
      state.enemies.push({
        enemyId: `tutorial_enemy_${number}`,
        enemyType: "standard",
        health: 15,
        status: "active",
        statusTurnsRemaining: 0
      });
    }
    state.enemies.push({
      enemyId: "tutorial_bulky_enemy",
      enemyType: "brute",
      health: 80,
      status: "active",
      statusTurnsRemaining: 0
    });
    state.strikeSignalled = true;
    state.fightTurns = 0;
    state.prompt = "Practice complete. Health and launcher charges are restored. The enemies signal a 20-damage strike for your next action. Attack, use the Tether Launcher, or dodge.";
    state.turnNumber += 1;
  } else if (state.stage === "final_fight") {
    const enemy = state.enemies.find((current) => current.health > 0);
    if (!enemy) {
      return { status: "invalid_state" };
    }

    let feedback = "";
    if (action === "attack") {
      enemy.health = Math.max(0, enemy.health - player.attack);
      feedback = "Basic attack deals 15 damage. ";
    } else if (action === "tether_launcher") {
      if (player.gadgets.tether_launcher.charges === 0) {
        return { status: "invalid_action", feedback: "The Tether Launcher has no charges. Attack or dodge." };
      }
      player.gadgets.tether_launcher.charges -= 1;
      enemy.health = Math.max(0, enemy.health - 10);
      feedback = "Tether Launcher deals 10 damage. ";
    } else if (action === "dodge") {
      feedback = "You dodge. ";
    } else {
      return { status: "invalid_action", feedback: "Attack, use the Tether Launcher, or dodge." };
    }

    if (enemy.health === 0) {
      enemy.status = "defeated";
    }
    state.fightTurns += 1;
    state.turnNumber += 1;

    const nextEnemy = state.enemies.find((current) => current.health > 0);
    if (!nextEnemy) {
      outcome = "victory";
    } else {
      if (state.strikeSignalled) {
        if (action === "dodge") {
          feedback += "The signalled strike misses. ";
        } else {
          player.health = Math.max(0, player.health - 20);
          feedback += "The enemy strike deals 20 damage. ";
        }
        state.strikeSignalled = false;
      } else {
        state.strikeSignalled = true;
      }

      if (player.health === 0) {
        outcome = "defeat";
      } else if (state.strikeSignalled) {
        state.prompt = feedback + "The enemies signal a 20-damage strike for your next action. Dodge to avoid it.";
      } else {
        state.prompt = feedback + "The enemies recover. No strike is coming on your next action.";
      }
    }
  } else {
    return { status: "invalid_action", feedback: state.prompt };
  }

  return { status: "action_applied", state, outcome };
};
