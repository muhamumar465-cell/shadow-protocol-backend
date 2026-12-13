import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "../db/connection.js";
import { missions, missionResults, playerMissions, users } from "../db/schema.js";
import { tutorialHubIntro } from "../data/data.js";

export const getMissions = async () => {
  return db.select().from(missions).orderBy(asc(missions.mission_id));
};

export const getMissionById = async (missionId) => {
  const result = await db.select().from(missions)
    .where(eq(missions.mission_id, missionId)).limit(1);

  return result[0] || null;
};

export const getPlayerMissions = async (userId) => {
  const player = await db.select({ user_id: users.user_id }).from(users)
    .where(eq(users.user_id, userId)).limit(1);

  if (player.length === 0) {
    return null;
  }

  const catalogue = await getMissions();
  const progressRows = await db.select({
    mission_id: playerMissions.mission_id,
    attempt_status: playerMissions.attempt_status,
    completion_count: playerMissions.completion_count,
    checkpoint_number: playerMissions.checkpoint_number,
    optional_bonus_claimed: playerMissions.optional_bonus_claimed,
    difficulty: playerMissions.difficulty
  }).from(playerMissions).where(eq(playerMissions.user_id, userId));

  return catalogue.map((mission) => {
    const progressRow = progressRows.find(
      (row) => row.mission_id === mission.mission_id
    );
    const progress = progressRow || {
      attempt_status: null,
      completion_count: 0,
      checkpoint_number: null,
      optional_bonus_claimed: 0,
      difficulty: null
    };

    let status = "locked";

    if (progressRow) {
      status = progress.attempt_status;

      if (status === "available" && progress.completion_count > 0) {
        status = "completed";
      }
    }

    return {
      ...mission,
      status,
      attempt_status: progress.attempt_status,
      completion_count: progress.completion_count,
      completed: progress.completion_count > 0,
      checkpoint_number: progress.checkpoint_number,
      optional_bonus_claimed: progress.optional_bonus_claimed,
      difficulty: progress.difficulty
    };
  });
};

export const getPlayerMissionById = async (userId, missionId) => {
  const progression = await getPlayerMissions(userId);

  if (progression === null) {
    return { status: "user_not_found" };
  }

  const row = progression.find((mission) => mission.mission_id === missionId);

  if (!row) {
    return { status: "mission_not_found" };
  }

  const {
    status, attempt_status, completion_count, completed, checkpoint_number,
    optional_bonus_claimed, difficulty, ...mission
  } = row;

  const results = await db.select().from(missionResults)
    .where(and(eq(missionResults.user_id, userId), eq(missionResults.mission_id, missionId)))
    .orderBy(desc(missionResults.completed_at), desc(missionResults.attempt_id));
  const pastResults = results.map(({ user_id, mission_id, ...result }) => result);

  let currentAttempt = null;
  if (attempt_status === "active" || attempt_status === "paused") {
    const attemptRows = await db.select({
      attempt_id: playerMissions.attempt_id,
      difficulty: playerMissions.difficulty,
      active_state: playerMissions.active_state
    }).from(playerMissions)
      .where(and(eq(playerMissions.user_id, userId), eq(playerMissions.mission_id, missionId)))
      .limit(1);
    const attempt = attemptRows[0];

    if (attempt) {
      const saved = attempt.active_state ? JSON.parse(attempt.active_state) : null;
      let state = null;

      if (saved !== null) {
        state = {
          stage: null,
          turn_number: saved.turnNumber,
          health: saved.health,
          prompt: saved.prompt,
          suit_code: saved.suitCode,
          focus: saved.focus,
          combo: saved.combo,
          is_dodging: saved.isDodging,
          strike_signalled: saved.strikeSignalled,
          main_objective_completed: saved.mainObjectiveCompleted,
          optional_objective_completed: saved.optionalObjectiveCompleted
        };

        if (saved.stage !== undefined && saved.stage !== null) {
          state.stage = saved.stage;
        } else if (saved.encounterStage !== undefined && saved.encounterStage !== null) {
          state.stage = saved.encounterStage;
        }
      }

      if (saved && saved.gadgets) {
        state.gadgets = {};
        for (const code of Object.keys(saved.gadgets)) {
          const gadget = saved.gadgets[code];
          state.gadgets[code] = {
            charges: gadget.charges,
            cooldown_remaining: gadget.cooldownRemaining,
            recharge_progress: gadget.rechargeProgress
          };
        }
      }

      if (saved && Array.isArray(saved.enemies)) {
        state.enemies = [];
        for (const enemy of saved.enemies) {
          state.enemies.push({
            enemy_id: enemy.enemyId,
            enemy_type: enemy.enemyType,
            health: enemy.health,
            status: enemy.status,
            status_turns_remaining: enemy.statusTurnsRemaining
          });
        }
      }

      currentAttempt = { attempt_id: attempt.attempt_id, difficulty: attempt.difficulty, state };
    }
  }

  return {
    status: "found",
    mission: {
      mission,
      progress: { status, attempt_status, completion_count, completed, checkpoint_number, optional_bonus_claimed, difficulty },
      pastResults,
      currentAttempt,
      hub_intro: missionId === 0 && completion_count > 0 ? tutorialHubIntro : null
    }
  };
};
