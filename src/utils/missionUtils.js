import { tutorialContent } from "../data/tutorialContent.js";
import { gameBalance, gadgetSeedData, suitSeedData, xpThresholds } from "../data/data.js";

// Mission state and recovery

export const createInitialPlayerState = ({ suit, gadgets, abilities }) => {
  const starting = gameBalance.starting;
  const passiveEffects = abilities.filter((ability) => ability.type === "passive")
    .map((ability) => ability.effect_code);
  const hasEffect = (code) => passiveEffects.includes(code);
  const maxHealth = starting.health + (hasEffect("health_plus_25") ? 25 : 0);

  const player = {
    health: maxHealth,
    maxHealth,
    attack: starting.attack * (hasEffect("attack_plus_20_percent") ? 1.2 : 1),
    resistance: starting.resistance + (hasEffect("resistance_plus_15_percent") ? 0.15 : 0),
    focus: starting.focus,
    maxFocus: starting.maxFocus,
    combo: starting.combo,
    comboGenerationMultiplier: hasEffect("combo_generation_double") ? 2 : 1,
    focusGenerationMultiplier: hasEffect("focus_generation_plus_25_percent") ? 1.25 : 1,
    healBetweenEncounters: hasEffect("heal_between_encounters_15") ? 15 : 0,
    suit: {
      code: suit.suit_code,
      effectCode: suit.effect_code,
      cooldownTurns: suit.ability_cooldown_turns,
      cooldownRemaining: 0
    },
    gadgets: {},
    abilities: {},
    statusEffects: []
  };

  // The loadout service has already applied purchased upgrades and passive bonuses.
  // Copy the values into this attempt so later combat changes cannot alter the loadout.
  for (const gadget of gadgets) {
    player.gadgets[gadget.code] = {
      upgradeLevel: gadget.upgradeLevel,
      charges: gadget.maxCharges,
      maxCharges: gadget.maxCharges,
      cooldownTurns: gadget.cooldownTurns,
      cooldownRemaining: 0,
      rechargeTurns: gadget.rechargeTurns,
      rechargeProgress: 0,
      effectCodes: [...gadget.effectCodes]
    };
  }

  for (const ability of abilities) {
    player.abilities[ability.ability_code] = {
      type: ability.type,
      effectCode: ability.effect_code
    };
  }
  return player;
};

const createTutorialPlayerState = () => {
  const tether = gadgetSeedData.find((gadget) => gadget.gadget_code === "tether_launcher");
  return createInitialPlayerState({
    suit: suitSeedData.find((suit) => suit.suit_code === "original_suit"),
    gadgets: [{
      code: tether.gadget_code,
      upgradeLevel: 0,
      maxCharges: tether.base_max_charges,
      cooldownTurns: tether.cooldown_turns,
      rechargeTurns: tether.recharge_turns,
      effectCodes: [tether.effect_code]
    }],
    abilities: []
  });
};

// Older Tutorial 0 saves placed these fields directly on the mission state.
export const getTutorialPlayerState = (state) => {
  if (state.player) return state.player;
  const player = createTutorialPlayerState();
  player.health = state.health;
  player.gadgets.tether_launcher.charges = state.gadgets.tether_launcher.charges;
  return player;
};



export const parseMissionState = (savedState) => {
  return savedState ? JSON.parse(savedState) : null;
};

export const prepareMissionRecovery = (mission, attemptId, nextStatus) => {
  if (!mission) return { status: "not_found" };
  if (mission.attempt_id !== attemptId) return { status: "invalid_attempt" };

  const expectedStatus = nextStatus === "paused" ? "active" : "paused";
  if (mission.attempt_status !== expectedStatus) {
    return { status: nextStatus === "paused" ? "not_active" : "not_paused" };
  }

  const state = parseMissionState(mission.recovery_state);
  let snapshot = mission.recovery_state;
  if (mission.mission_id > 0 && nextStatus === "paused") {
    // Rewind gameplay without making an earlier action sequence valid again.
    state.turnNumber = parseMissionState(mission.active_state).turnNumber + 1;
    snapshot = JSON.stringify(state);
  }
  return {
    status: "ready",
    expectedStatus,
    changes: {
      attempt_status: nextStatus,
      active_state: snapshot,
      recovery_state: snapshot
    },
    state
  };
};

export const toMissionDetailState = (savedState) => {
  if (savedState === null) {
    return null;
  }

  const state = {
    stage: null,
    turn_number: savedState.turnNumber,
    health: savedState.player?.health ?? savedState.health,
    prompt: savedState.prompt,
    suit_code: savedState.player?.suit?.code ?? savedState.suitCode,
    focus: savedState.player?.focus ?? savedState.focus,
    combo: savedState.player?.combo ?? savedState.combo,
    is_dodging: savedState.isDodging,
    strike_signalled: savedState.strikeSignalled,
    main_objective_completed: savedState.mainObjectiveCompleted,
    optional_objective_completed: savedState.optionalObjectiveCompleted
  };

  if (savedState.stage !== undefined && savedState.stage !== null) {
    state.stage = savedState.stage;
  } else if (savedState.encounterStage !== undefined && savedState.encounterStage !== null) {
    state.stage = savedState.encounterStage;
  }

  if (savedState.phase !== undefined) state.phase = savedState.phase;
  if (savedState.location !== undefined) state.location = savedState.location;
  if (savedState.dialogueIndex !== undefined) state.dialogue_index = savedState.dialogueIndex;
  if (savedState.checkpointNumber !== undefined) state.checkpoint_number = savedState.checkpointNumber;
  if (savedState.player) {
    state.player = structuredClone(savedState.player);
    state.player.tether_charges = savedState.player.gadgets?.tether_launcher?.charges ?? savedState.player.tetherCharges;
  }
  if (savedState.objectives) state.objectives = { ...savedState.objectives };

  const gadgets = savedState.player?.gadgets ?? savedState.gadgets;
  if (gadgets) {
    state.gadgets = {};
    for (const code of Object.keys(gadgets)) {
      const gadget = gadgets[code];
      state.gadgets[code] = {
        charges: gadget.charges,
        cooldown_remaining: gadget.cooldownRemaining,
        recharge_progress: gadget.rechargeProgress
      };
    }
  }

  if (Array.isArray(savedState.enemies)) {
    state.enemies = savedState.enemies.map((enemy) => ({
      enemy_id: enemy.enemyId,
      enemy_type: enemy.enemyType,
      health: enemy.health,
      status: enemy.status,
      status_turns_remaining: enemy.statusTurnsRemaining
    }));
  }

  return state;
};

export const createMission0InitialState = () => ({
  stage: "briefing",
  prompt: tutorialContent.prompts.briefing,
  turnNumber: 0,
  player: createTutorialPlayerState()
});

export const createMission1InitialState = (playerStats) => ({
  stage: "opening_dialogue",
  dialogueIndex: 0,
  location: "starting_rooftop",
  turnNumber: 0,
  checkpointNumber: 0,
  player: createInitialPlayerState(playerStats),
  enemies: [],
  objectives: {
    approachRoofCleared: false,
    antennaRoofCleared: false,
    jammerDestroyed: false,
    tabletRecovered: false
  }
});

export const createInitialState = (missionId, playerStats = {}) => {
  if (missionId === 0) {
    return createMission0InitialState(playerStats);
  }
  if (missionId === 1) {
    return createMission1InitialState(playerStats);
  }
  return null;
};

// Mission scoring

// Calculate the score of a successful campaign attempt from its saved combat statistics.
// targetTurns is supplied by the mission so different encounters can have different targets.
export const calculateMissionScore = (damageReceived, maxHealth, turnsTaken, targetTurns, optionalObjectiveMet) => {
  const weights = gameBalance.score;

  // Losing an amount equal to maximum health costs all damage avoidance points.
  const damageAvoided = Math.max(0, 1 - damageReceived / maxHealth);
  const damagePoints = Math.round(damageAvoided * weights.damageAvoidanceMax);

  // Clearing within the turn target earns full points. Slower clears earn proportionally fewer.
  const turnEfficiency = Math.min(1, targetTurns / Math.max(1, turnsTaken));
  const turnPoints = Math.round(turnEfficiency * weights.turnEfficiencyMax);

  const optionalPoints = optionalObjectiveMet ? weights.optionalObjective : 0;
  const score = weights.completion + damagePoints + turnPoints + optionalPoints;

  // Find the rank whose configured score range includes this result.
  for (const rank of Object.keys(gameBalance.ranks)) {
    const [minimum, maximum] = gameBalance.ranks[rank];
    if (score >= minimum && score <= maximum) {
      return { score, rank };
    }
  }
};

// Player levels

export const calculateLevel = (xp) => {
    let level = 1;

    for (let index = 0; index < xpThresholds.length; index += 1) {
        if (xp >= xpThresholds[index]) {
            level = index + 1;
        }
    }

    return Math.min(level, gameBalance.maxLevel);
};
