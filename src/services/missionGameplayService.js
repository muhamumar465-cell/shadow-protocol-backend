import { db } from "../db/connection.js";
import { isDatabaseBusy } from "../utilites/databaseUtils.js";
import { achievements, missionResults, missions, playerAchievements, playerMissions, users } from "../db/schema.js";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { calculateLevel } from "../utilites/progressionUtils.js";
import { tutorialHubIntro } from "../data/data.js";
import { hubOnboardingSteps } from "../data/hubOnboarding.js";

export const startTutorial = async (userId) => {
  const result=await db.transaction(async (tx)=>{
    const user = await tx.select().from(users).where(eq(users.user_id, userId)).limit(1);
    if (!user || user.length === 0) {
      return { status: "not_found" };
    }

    const activeMission = await tx.select({ mission_id: playerMissions.mission_id })
          .from(playerMissions)
          .where(and(
            eq(playerMissions.user_id, userId),
            eq(playerMissions.attempt_status, "active")
          ))
          .limit(1);
    
        if (activeMission.length > 0) {
          return { status: "active_mission" };
        }

    const pausedMission = await tx.select({ mission_id: playerMissions.mission_id })
          .from(playerMissions)
          .where(and(
            eq(playerMissions.user_id, userId),
            eq(playerMissions.mission_id, 0),
            eq(playerMissions.attempt_status, "paused")
          ))
          .limit(1);
    
        if (pausedMission.length > 0) {
          return { status: "paused_mission" };
        }
    
    const attemptId = randomUUID();

    const initialState = {
      stage: "briefing",
      prompt: "Welcome to Shadow Protocol. Practise attacking, dodging, and using the Tether Launcher before your first fight.",
      turnNumber: 0,
      health: 100,
      suitCode: "original_suit",
      gadgets: { tether_launcher: { charges: 5 } }
    };
    const savedState = JSON.stringify(initialState);

    const updated = await tx.update(playerMissions)
      .set({
        attempt_status: "active",
        attempt_id: attemptId,
        difficulty: null,
        checkpoint_number: 0,
        active_state: savedState,
        recovery_state: savedState
      })
      .where(and(
        eq(playerMissions.user_id, userId),
        eq(playerMissions.mission_id, 0),
        eq(playerMissions.attempt_status, "available")
      ))
      .returning({ attempt_id: playerMissions.attempt_id });

    if(updated.length === 0){
      return { status: "start_conflict"}
    }

    return {
      status: "started",
      tutorial: {
        mission_id: 0,
        attempt_status: "active",
        attempt_id: attemptId,
        stage: initialState.stage,
        prompt: initialState.prompt,
        turn_number: initialState.turnNumber,
        health: initialState.health,
        suit_code: initialState.suitCode,
        gadgets: initialState.gadgets
      }
    };
  });
  return result;
};

export const tutorialActions = async (userId, attemptId, turnNumber, action) => {
  try {
    const result = await db.transaction(async (tx) => {
      const missionRow = await tx.select().from(playerMissions)
        .where(and(
          eq(playerMissions.user_id, userId),
          eq(playerMissions.mission_id, 0)
        ))
        .limit(1);

      if (missionRow.length === 0) {
        return { status: "not_found" };
      }

      const mission = missionRow[0];

      if(mission.attempt_id !== attemptId){
        return { status: "invalid_attempt" };
      }
      if(mission.attempt_status !== "active"){
        return { status: "not_active" };
      }

      const savedState = mission.active_state ? JSON.parse(mission.active_state) : null;

      if(!savedState){
        return { status: "invalid_state" };
      }
      if(savedState.turnNumber !== turnNumber){
        return { status: "invalid_turn" };
      }

      let outcome = null;
      if(savedState.stage === "briefing" && action === "continue"){
        savedState.stage = "attack_practice";
        savedState.prompt = "Use a basic attack to hit the target.";
        savedState.turnNumber += 1;
      }

      else if(savedState.stage === "attack_practice" && action === "attack"){
        savedState.stage = "dodge_practice";
        savedState.prompt = "The enemy raises its arm. A strike is coming on your next action. Dodge now.";
        savedState.turnNumber += 1;
      }

      else if(savedState.stage === "dodge_practice" && action === "dodge"){
        savedState.stage = "launcher_practice";
        savedState.prompt = "Good dodge! Now use the Tether Launcher on the practice target.";
        savedState.turnNumber += 1;
      }

      else if(savedState.stage === "launcher_practice" && action === "tether_launcher"){
        savedState.stage = "final_fight";
        savedState.health = 100;
        savedState.gadgets.tether_launcher.charges = 5;
        savedState.enemies = [];
        for (let number = 1; number <= 4; number += 1) {
          savedState.enemies.push({
            enemyId: `tutorial_enemy_${number}`,
            enemyType: "standard",
            health: 15,
            status: "active",
            statusTurnsRemaining: 0
          });
        }
        savedState.enemies.push({
          enemyId: "tutorial_bulky_enemy",
          enemyType: "brute",
          health: 80,
          status: "active",
          statusTurnsRemaining: 0
        });
        savedState.strikeSignalled = true;
        savedState.fightTurns = 0;
        savedState.prompt = "Practice complete. Health and launcher charges are restored. The enemies signal a 20-damage strike for your next action. Attack, use the Tether Launcher, or dodge.";
        savedState.turnNumber += 1;
      }

      else if(savedState.stage === "final_fight"){
        const enemy = savedState.enemies.find((current) => current.health > 0);
        if (!enemy) {
          return { status: "invalid_state" };
        }

        let feedback = "";
        if (action === "attack") {
          enemy.health = Math.max(0, enemy.health - 15);
          feedback = "Basic attack deals 15 damage. ";
        } else if (action === "tether_launcher") {
          if (savedState.gadgets.tether_launcher.charges === 0) {
            return { status: "invalid_action", feedback: "The Tether Launcher has no charges. Attack or dodge." };
          }
          savedState.gadgets.tether_launcher.charges -= 1;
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
        savedState.fightTurns += 1;
        savedState.turnNumber += 1;

        const nextEnemy = savedState.enemies.find((current) => current.health > 0);
        if (!nextEnemy) {
          outcome = "victory";
        } else {
          if (savedState.strikeSignalled) {
            if (action === "dodge") {
              feedback += "The signalled strike misses. ";
            } else {
              savedState.health = Math.max(0, savedState.health - 20);
              feedback += "The enemy strike deals 20 damage. ";
            }
            savedState.strikeSignalled = false;
          } else {
            savedState.strikeSignalled = true;
          }

          if (savedState.health === 0) {
            outcome = "defeat";
          } else if (savedState.strikeSignalled) {
            savedState.prompt = feedback + "The enemies signal a 20-damage strike for your next action. Dodge to avoid it.";
          } else {
            savedState.prompt = feedback + "The enemies recover. No strike is coming on your next action.";
          }
        }
      }

      else{
        return { status: "invalid_action", feedback: savedState.prompt };
      }

      if (outcome !== null) {
        const clearedRun = {
          attempt_status: "available",
          attempt_id: null,
          difficulty: null,
          checkpoint_number: 0,
          active_state: null,
          recovery_state: null
        };
        if (outcome === "victory") {
          clearedRun.completion_count = sql`${playerMissions.completion_count} + 1`;
        }

        const ended = await tx.update(playerMissions)
          .set(clearedRun)
          .where(and(
            eq(playerMissions.user_id, userId),
            eq(playerMissions.mission_id, 0),
            eq(playerMissions.attempt_id, attemptId),
            eq(playerMissions.attempt_status, "active"),
            eq(playerMissions.active_state, mission.active_state)
          ))
          .returning({ completion_count: playerMissions.completion_count });

        if (ended.length === 0) {
          return { status: "update_conflict" };
        }

        if (outcome === "defeat") {
          const userRows = await tx.select({ xp: users.xp }).from(users)
            .where(eq(users.user_id, userId)).limit(1);
          const level = calculateLevel(userRows[0].xp);

          return {
            status: "action_applied",
            tutorial: {
              attempt_id: attemptId,
              stage: "result",
              outcome: "defeat",
              prompt: "You were defeated. Start Tutorial 0 again to retry.",
              turn_number: savedState.turnNumber,
              health: 0,
              completion_count: mission.completion_count,
              first_clear: false,
              credits_awarded: 0,
              xp_awarded: 0,
              level_before: level,
              level_after: level,
              ability_points_awarded: 0,
              achievements_unlocked: [],
              missions_unlocked: [],
              hub_intro: []
            }
          };
        }

        const tutorialRows = await tx.select().from(missions)
          .where(eq(missions.mission_id, 0)).limit(1);

        const firstClear = mission.completion_count === 0;
        const tutorial = tutorialRows[0];
        const creditsAwarded = firstClear ? tutorial.base_reward_credits : tutorial.replay_reward_credits;
        const xpAwarded = firstClear ? tutorial.base_reward_xp : tutorial.replay_reward_xp;
        const completedAt = new Date().toISOString();
        const userRows = await tx.select({ xp: users.xp }).from(users)
          .where(eq(users.user_id, userId)).limit(1);

        const levelBefore = calculateLevel(userRows[0].xp);
        const levelAfter = calculateLevel(userRows[0].xp + xpAwarded);

        await tx.insert(missionResults).values({
          attempt_id: attemptId,
          user_id: userId,
          mission_id: 0,
          difficulty: null,
          completed_at: completedAt,
          turns_taken: savedState.fightTurns,
          damage_received: 100 - savedState.health,
          highest_combo: 0,
          optional_objective_met: 0,
          score: null,
          rank: null,
          credits_awarded: creditsAwarded,
          xp_awarded: xpAwarded
        });

        let pointsAwarded = 0;
        const achievementsUnlocked = [];
        const missionsUnlocked = [];
        if (firstClear) {
          pointsAwarded = levelAfter - levelBefore;

          await tx.update(users).set({
            credits: sql`${users.credits} + ${creditsAwarded}`,
            xp: sql`${users.xp} + ${xpAwarded}`,
            ability_points: sql`${users.ability_points} + ${pointsAwarded}`
          }).where(eq(users.user_id, userId));

          const firstSteps = await tx.select({
            achievement_id: achievements.achievement_id,
            name: achievements.name
          })
            .from(achievements).where(eq(achievements.achievement_code, "first_steps")).limit(1);
          const grantedAchievement = await tx.insert(playerAchievements).values({
            user_id: userId,
            achievement_id: firstSteps[0].achievement_id,
            unlocked_at: completedAt
          }).onConflictDoNothing().returning({ achievement_id: playerAchievements.achievement_id });
          if (grantedAchievement.length > 0) {
            achievementsUnlocked.push(firstSteps[0]);
          }

          const missionOne = await tx.select({
            mission_id: missions.mission_id,
            title: missions.title
          })
            .from(missions).where(eq(missions.mission_id, 1)).limit(1);
          const grantedMission = await tx.insert(playerMissions).values({
            user_id: userId,
            mission_id: missionOne[0].mission_id,
            completion_count: 0,
            attempt_status: "available",
            attempt_id: null,
            difficulty: null,
            checkpoint_number: 0,
            active_state: null,
            recovery_state: null,
            optional_bonus_claimed: 0
          }).onConflictDoNothing().returning({ mission_id: playerMissions.mission_id });
          if (grantedMission.length > 0) {
            missionsUnlocked.push(missionOne[0]);
          }
        }

        return {
          status: "action_applied",
          tutorial: {
            attempt_id: attemptId,
            stage: "result",
            outcome: "victory",
            prompt: firstClear
              ? "Tutorial complete! You earned your first-clear rewards. Explore the hub before Mission 1."
              : "Tutorial replay complete. Replays award no credits or XP.",
            turn_number: savedState.turnNumber,
            health: savedState.health,
            completion_count: ended[0].completion_count,
            first_clear: firstClear,
            credits_awarded: creditsAwarded,
            xp_awarded: xpAwarded,
            level_before: levelBefore,
            level_after: levelAfter,
            ability_points_awarded: pointsAwarded,
            achievements_unlocked: achievementsUnlocked,
            missions_unlocked: missionsUnlocked,
            hub_intro: tutorialHubIntro
          }
        };
      }

        const updatedState = JSON.stringify(savedState);
        const updated = await tx.update(playerMissions)
          .set({ active_state: updatedState })
          .where(and(
            eq(playerMissions.user_id, userId),
            eq(playerMissions.mission_id, 0),
            eq(playerMissions.attempt_id, attemptId),
            eq(playerMissions.attempt_status, "active"),
            eq(playerMissions.active_state, mission.active_state)
          ))
          .returning({ attempt_id: playerMissions.attempt_id });

        if(updated.length === 0){
          return { status: "update_conflict" };
        }
        return {
          status:'action_applied',
          tutorial: {
            attempt_id: attemptId,
            stage: savedState.stage,
            prompt: savedState.prompt,
            turn_number: savedState.turnNumber,
            health: savedState.health,
            gadgets: savedState.gadgets,
            enemies: savedState.enemies,
            strike_signalled: savedState.strikeSignalled
          }
        };
    });
    return result;
  } catch (error) {
    if (isDatabaseBusy(error)) {
      return { status: "update_conflict" };
    }
    throw error;
  }
}

export const pauseTutorial = async (userId, attemptId) => {
  try {
    return await db.transaction(async (tx) => {
      const rows = await tx.select().from(playerMissions)
        .where(and(eq(playerMissions.user_id, userId), eq(playerMissions.mission_id, 0)))
        .limit(1);

      if (rows.length === 0) {
        return { status: "not_found" };
      }

      const mission = rows[0];
      if (mission.attempt_id !== attemptId) {
        return { status: "invalid_attempt" };
      }
      if (mission.attempt_status !== "active") {
        return { status: "not_active" };
      }

      const updated = await tx.update(playerMissions)
        .set({
          attempt_status: "paused",
          active_state: mission.recovery_state
        })
        .where(and(
          eq(playerMissions.user_id, userId),
          eq(playerMissions.mission_id, 0),
          eq(playerMissions.attempt_id, attemptId),
          eq(playerMissions.attempt_status, "active"),
          eq(playerMissions.active_state, mission.active_state)
        ))
        .returning({ attempt_id: playerMissions.attempt_id });

      if (updated.length === 0) {
        return { status: "pause_conflict" };
      }

      const state = JSON.parse(mission.recovery_state);
      return {
        status: "paused",
        tutorial: {
          mission_id: 0,
          attempt_status: "paused",
          attempt_id: attemptId,
          stage: state.stage,
          prompt: state.prompt,
          turn_number: state.turnNumber,
          health: state.health,
          suit_code: state.suitCode,
          gadgets: state.gadgets
        }
      };
    });
  } catch (error) {
    if (isDatabaseBusy(error)) {
      return { status: "pause_conflict" };
    }
    throw error;
  }
};

export const resumeTutorial = async (userId, attemptId) => {
  try {
    return await db.transaction(async (tx) => {
      const rows = await tx.select().from(playerMissions)
        .where(and(eq(playerMissions.user_id, userId), eq(playerMissions.mission_id, 0)))
        .limit(1);

      if (rows.length === 0) {
        return { status: "not_found" };
      }

      const mission = rows[0];
      if (mission.attempt_id !== attemptId) {
        return { status: "invalid_attempt" };
      }
      if (mission.attempt_status !== "paused") {
        return { status: "not_paused" };
      }

      const activeMission = await tx.select({ mission_id: playerMissions.mission_id })
        .from(playerMissions)
        .where(and(
          eq(playerMissions.user_id, userId),
          eq(playerMissions.attempt_status, "active")
        ))
        .limit(1);

      if (activeMission.length > 0) {
        return { status: "active_mission" };
      }

      const updated = await tx.update(playerMissions)
        .set({
          attempt_status: "active",
          active_state: mission.recovery_state
        })
        .where(and(
          eq(playerMissions.user_id, userId),
          eq(playerMissions.mission_id, 0),
          eq(playerMissions.attempt_id, attemptId),
          eq(playerMissions.attempt_status, "paused"),
          eq(playerMissions.active_state, mission.active_state)
        ))
        .returning({ attempt_id: playerMissions.attempt_id });

      if (updated.length === 0) {
        return { status: "resume_conflict" };
      }

      const state = JSON.parse(mission.recovery_state);
      return {
        status: "resumed",
        tutorial: {
          mission_id: 0,
          attempt_status: "active",
          attempt_id: attemptId,
          stage: state.stage,
          prompt: state.prompt,
          turn_number: state.turnNumber,
          health: state.health,
          suit_code: state.suitCode,
          gadgets: state.gadgets
        }
      };
    });
  } catch (error) {
    if (isDatabaseBusy(error)) {
      return { status: "resume_conflict" };
    }
    throw error;
  }
};

export const getHubOnboarding = async (userId, requestedStep) => {
  const userRows = await db.select({
    hub_onboarding_step: users.hub_onboarding_step
  }).from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  if (userRows.length === 0) {
    return { status: "user_not_found" };
  }

  const tutorialResult = await db.select({ attempt_id: missionResults.attempt_id })
    .from(missionResults)
    .where(and(
      eq(missionResults.user_id, userId),
      eq(missionResults.mission_id, 0)
    ))
    .limit(1);

  if (tutorialResult.length === 0) {
    return { status: "found", onboarding: { status: "locked", step: null, saved_step: null } };
  }

  const savedStep = userRows[0].hub_onboarding_step;

  if (!Number.isInteger(savedStep) || savedStep < 0 || savedStep > 6) {
    return { status: "invalid_state" };
  }

  let step = savedStep;
  if (requestedStep !== undefined) {
    if (!Number.isInteger(requestedStep) || requestedStep < 0 || requestedStep > 6) {
      return { status: "invalid_step" };
    }
    if (requestedStep > savedStep) {
      return { status: "step_not_reached" };
    }
    step = requestedStep;
  }

  return {
    status: "found",
    onboarding: {
      step,
      saved_step: savedStep,
      ...hubOnboardingSteps[step]
    }
  };
};

export const advanceHubOnboarding = async (userId, expectedStep) => {
  try {
    return await db.transaction(async (tx) => {
      const userRows = await tx.select({
        hub_onboarding_step: users.hub_onboarding_step
      }).from(users)
        .where(eq(users.user_id, userId))
        .limit(1);

      if (userRows.length === 0) {
        return { status: "user_not_found" };
      }

      const tutorialResult = await tx.select({ attempt_id: missionResults.attempt_id })
        .from(missionResults)
        .where(and(
          eq(missionResults.user_id, userId),
          eq(missionResults.mission_id, 0)
        ))
        .limit(1);

      if (tutorialResult.length === 0) {
        return { status: "onboarding_locked" };
      }

      const step = userRows[0].hub_onboarding_step;
      if (step !== expectedStep) {
        return { status: "step_conflict" };
      }
      if (step === 6) {
        return { status: "already_completed" };
      }

      const nextStep = step + 1;
      const updated = await tx.update(users)
        .set({ hub_onboarding_step: nextStep })
        .where(and(
          eq(users.user_id, userId),
          eq(users.hub_onboarding_step, expectedStep)
        ))
        .returning({ hub_onboarding_step: users.hub_onboarding_step });

      if (updated.length === 0) {
        return { status: "step_conflict" };
      }

      return {
        status: nextStep === 6 ? "completed" : "advanced",
        onboarding: {
          step: nextStep,
          saved_step: nextStep,
          ...hubOnboardingSteps[nextStep]
        }
      };
    });
  } catch (error) {
    if (isDatabaseBusy(error)) {
      return { status: "step_conflict" };
    }
    throw error;
  }
};
