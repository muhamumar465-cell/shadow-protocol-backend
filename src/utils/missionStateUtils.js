export const parseMissionState = (savedState) => {
  return savedState ? JSON.parse(savedState) : null;
};

export const toMissionDetailState = (savedState) => {
  if (savedState === null) {
    return null;
  }

  const state = {
    stage: null,
    turn_number: savedState.turnNumber,
    health: savedState.health,
    prompt: savedState.prompt,
    suit_code: savedState.suitCode,
    focus: savedState.focus,
    combo: savedState.combo,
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

  if (savedState.gadgets) {
    state.gadgets = {};
    for (const code of Object.keys(savedState.gadgets)) {
      const gadget = savedState.gadgets[code];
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
