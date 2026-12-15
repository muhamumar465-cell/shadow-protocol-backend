export const resolveTutorialTurn = (state, action) => {
  // The caller supplies the game state it just loaded for this turn.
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
    state.health = 100;
    state.gadgets.tether_launcher.charges = 5;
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
      enemy.health = Math.max(0, enemy.health - 15);
      feedback = "Basic attack deals 15 damage. ";
    } else if (action === "tether_launcher") {
      if (state.gadgets.tether_launcher.charges === 0) {
        return { status: "invalid_action", feedback: "The Tether Launcher has no charges. Attack or dodge." };
      }
      state.gadgets.tether_launcher.charges -= 1;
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
          state.health = Math.max(0, state.health - 20);
          feedback += "The enemy strike deals 20 damage. ";
        }
        state.strikeSignalled = false;
      } else {
        state.strikeSignalled = true;
      }

      if (state.health === 0) {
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
