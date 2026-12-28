import { db } from "../db/index.js";
import { eq, count, countDistinct, and, ne, asc, desc, gte, sql } from "drizzle-orm";
import {
  gadgets,
  playerGadgets,
  playerAchievements,
  abilities,
  playerAbilities,
  users,
  suits,
  playerSuits,
  missions,
  playerMissions,
  achievements,
  missionResults
} from "../db/schema.js";
import { randomUUID } from "node:crypto";
import { calculateLevel } from "../utils/missionUtils.js";


// Build the response for a single requested profile field.
const buildUserProfile = async (user, field) => {
    const response = { user_id: user.user_id, username: user.username };

    if (field === "level") {
        response.level = calculateLevel(user.xp);
    } else if (field === "gadgets") {
        response.gadgets = await listProfileGadgets(user.user_id);
    } else if (field === "achievements") {
        const [achievementCount] = await countUserAchievements(user.user_id);
        response.achievements = achievementCount.total;
    } else if (field === "abilities") {
        response.abilities = await listProfileAbilities(user.user_id);
    }

    return response;
};

// CREATE
export const createUserAccount = async (username) => {
    const result = await db.transaction(async (tx) => {
        const existingUser = await findUserByUsername(username, tx);

        if (existingUser.length > 0) {
            return { status: "duplicate" };
        }

        const defaultSuit = await findStarterSuit(tx);

        if (defaultSuit.length === 0) {
            throw new Error("Original Suit catalogue record is missing.");
        }

        const userId = randomUUID();
        const acquiredAt = new Date().toISOString();

        const createdUsers = await insertUser(userId, username, defaultSuit[0].suit_id, tx);

        const defaultGadget = await findStarterGadget(tx);

        if (defaultGadget.length === 0) {
            throw new Error("Tether Launcher catalogue record is missing.");
        }

        await insertStarterGadget(userId, defaultGadget[0].gadget_id, tx);

        await insertStarterSuit(userId, defaultSuit[0].suit_id, acquiredAt, tx);

        const tutorialMission = await findTutorialMission(tx);

        if (tutorialMission.length === 0) {
            throw new Error("Tutorial mission catalogue record is missing.");
        }

        await insertTutorialAccess(userId, tutorialMission[0].mission_id, tx);

        return { status: "created", user: createdUsers[0] };
    });

    return result;
};

// READ
export const getUsers = async (username, sortBy, order) => {
    const result = await listUserSummaries(username);

    const userSummaries = result.map((user) => ({
        user_id: user.user_id,
        username: user.username,
        level: calculateLevel(user.xp),
        credits: user.credits,
        gadgets: user.gadgets,
        achievements: user.achievements
    }));


    if (sortBy) {
        userSummaries.sort((firstUser, secondUser) => {
            if (order === "desc") {
                return secondUser[sortBy] - firstUser[sortBy];
            }

            return firstUser[sortBy] - secondUser[sortBy];
        });
    }

    return userSummaries;
};

export const findUserById = async (userId, requestedField) => {
    const result = await findPublicUser(userId);

    if (result.length === 0) {
        return null;
    }

    if (!requestedField) {
        return result[0];
    }

    return buildUserProfile(result[0], requestedField);
};

// UPDATE
export const updateUsername = async (userId, username) => {
    return db.transaction(async (tx) => {
        if (!(await userExists(userId, tx))) {
            return { status: "not_found" };
        }

        const duplicateUsername = await findOtherUserByUsername(userId, username, tx);

        if (duplicateUsername.length > 0) {
            return { status: "duplicate" };
        }

        const updatedUsers = await updateUserName(userId, username, tx);

        return { status: "updated", user: updatedUsers[0] };
    });
};

// DELETE
export const deleteUserById = async (userId) => {
    return db.transaction(async (tx) => {
        if (!(await userExists(userId, tx))) {
            return false;
        }

        await deleteUser(userId, tx);
        return true;
    });
};

// Player statistics

export const getUserStats = async (userId) => {
  const found = await findUserStatsIdentity(userId);

  if (found.length === 0) return null;

  const progress = await listUserMissionCounts(userId);

  const results = await listUserStatsResults(userId);

  const achievementRows = await countUserAchievements(userId);

  let missionsCompleted = 0;
  let totalCompletions = 0;
  for (const row of progress) {
    if (row.completion_count > 0) missionsCompleted += 1;
    totalCompletions += row.completion_count;
  }

  const completionsByDifficulty = { easy: 0, normal: 0, hard: 0 };
  let optionalObjectivesCompleted = 0;
  let highestCombo = 0;
  const bestScores = [];

  for (const result of results) {
    if (result.highest_combo > highestCombo) highestCombo = result.highest_combo;
    if (result.mission_id === 0) continue;

    completionsByDifficulty[result.difficulty] += 1;
    if (result.optional_objective_met === 1) optionalObjectivesCompleted += 1;

    const existingBest = bestScores.find((best) =>
      best.mission_id === result.mission_id && best.difficulty === result.difficulty
    );
    if (!existingBest) {
      bestScores.push({
        mission_id: result.mission_id,
        difficulty: result.difficulty,
        score: result.score,
        rank: result.rank,
        turns_taken: result.turns_taken,
        damage_received: result.damage_received,
        highest_combo: result.highest_combo
      });
    }
  }

  const difficultyOrder = { easy: 0, normal: 1, hard: 2 };
  bestScores.sort((first, second) => {
    if (first.mission_id !== second.mission_id) {
      return first.mission_id - second.mission_id;
    }
    return difficultyOrder[first.difficulty] - difficultyOrder[second.difficulty];
  });

  return {
    user_id: found[0].user_id,
    username: found[0].username,
    level: calculateLevel(found[0].xp),
    achievements: achievementRows[0].total,
    missions_completed: missionsCompleted,
    total_completions: totalCompletions,
    optional_objectives_completed: optionalObjectivesCompleted,
    highest_combo: highestCombo,
    completions_by_difficulty: completionsByDifficulty,
    best_scores: bestScores
  };
};

// Database queries used by the service functions above.

const listProfileGadgets = (userId) => {
  return db.select({
      gadget_id: gadgets.gadget_id,
      name: gadgets.name,
      upgrade_level: playerGadgets.upgrade_level
  }).from(playerGadgets)
    .innerJoin(gadgets, eq(playerGadgets.gadget_id, gadgets.gadget_id))
    .where(eq(playerGadgets.user_id, userId))
    .orderBy(asc(gadgets.gadget_id));
};

const countUserAchievements = (userId) => {
  return db.select({
      total: count(playerAchievements.achievement_id)
  }).from(playerAchievements)
    .where(eq(playerAchievements.user_id, userId));
};

const listProfileAbilities = (userId) => {
  return db.select({
      ability_id:playerAbilities.ability_id,
      name:abilities.name
  }).from(playerAbilities)
    .innerJoin(abilities, eq(playerAbilities.ability_id, abilities.ability_id))
    .where(eq(playerAbilities.user_id, userId));
};

const findUserByUsername = (username, tx) => {
  return tx.select({ user_id: users.user_id })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);
};

const findStarterSuit = (tx) => {
  return tx.select({ suit_id: suits.suit_id })
      .from(suits)
      .where(eq(suits.suit_code, "original_suit"))
      .limit(1);
};

const insertUser = (userId, username, suitId, tx) => {
  return tx.insert(users).values({
      user_id: userId,
      username: username,
      credits: 0,
      xp: 0,
      ability_points: 0,
      equipped_suit_id: suitId,
      equipped_title_id: null
  }).returning({
      user_id: users.user_id,
      username: users.username,
      credits: users.credits,
      xp: users.xp,
      ability_points: users.ability_points,
      equipped_suit_id: users.equipped_suit_id,
      equipped_title_id: users.equipped_title_id
  });
};

const findStarterGadget = (tx) => {
  return tx.select({ gadget_id: gadgets.gadget_id })
      .from(gadgets)
      .where(eq(gadgets.gadget_code, "tether_launcher"))
      .limit(1);
};

const insertStarterGadget = (userId, gadgetId, tx) => {
  return tx.insert(playerGadgets).values({
      user_id: userId,
      gadget_id: gadgetId,
      upgrade_level: 0
  });
};

const insertStarterSuit = (userId, suitId, acquiredAt, tx) => {
  return tx.insert(playerSuits).values({
      user_id: userId,
      suit_id: suitId,
      acquired_at: acquiredAt
  });
};

const findTutorialMission = (tx) => {
  return tx.select({ mission_id: missions.mission_id })
      .from(missions)
      .where(eq(missions.mission_id, 0))
      .limit(1);
};

const insertTutorialAccess = (userId, missionId, tx) => {
  return tx.insert(playerMissions).values({
      user_id: userId,
      mission_id: missionId,
      completion_count: 0,
      attempt_status: "available",
      attempt_id: null,
      difficulty: null,
      checkpoint_number: 0,
      active_state: null,
      recovery_state: null,
      optional_bonus_claimed: 0
  });
};

const listUserSummaries = (username) => {
  const usernameCondition = username ? eq(users.username, username) : undefined;
  return db.select({
      user_id: users.user_id,
      username: users.username,
      xp: users.xp,
      credits: users.credits,
      gadgets: countDistinct(playerGadgets.gadget_id),
      achievements: countDistinct(playerAchievements.achievement_id)
  }).from(users)
    .leftJoin(playerGadgets, eq(users.user_id, playerGadgets.user_id))
    .leftJoin(playerAchievements, eq(users.user_id, playerAchievements.user_id))
    .where(usernameCondition)
    .groupBy(users.user_id, users.username, users.xp, users.credits);
};

const findPublicUser = (userId) => {
  const userColumns = {
    user_id: users.user_id,
    username: users.username,
    credits: users.credits,
    xp: users.xp,
    ability_points: users.ability_points,
    equipped_suit_id: users.equipped_suit_id,
    equipped_title_id: users.equipped_title_id
  };
  return db.select(userColumns)
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);
};

const findOtherUserByUsername = (userId, username, tx) => {
  return tx.select({ user_id: users.user_id })
      .from(users)
      .where(and(eq(users.username, username), ne(users.user_id, userId)))
      .limit(1);
};

const updateUserName = (userId, username, tx) => {
  return tx.update(users)
      .set({ username })
      .where(eq(users.user_id, userId))
      .returning({
          user_id: users.user_id,
          username: users.username,
          credits: users.credits,
          xp: users.xp,
          ability_points: users.ability_points
      });
};

const deleteUser = (userId, tx) => {
  return tx.delete(users).where(eq(users.user_id, userId));
};

const findUserStatsIdentity = (userId) => {
  return db.select({
    user_id: users.user_id,
    username: users.username,
    xp: users.xp
  }).from(users).where(eq(users.user_id, userId)).limit(1);
};

const listUserMissionCounts = (userId) => {
  return db.select({
    mission_id: playerMissions.mission_id,
    completion_count: playerMissions.completion_count
  }).from(playerMissions).where(eq(playerMissions.user_id, userId));
};

const listUserStatsResults = (userId) => {
  return db.select({
    mission_id: missionResults.mission_id,
    difficulty: missionResults.difficulty,
    score: missionResults.score,
    rank: missionResults.rank,
    turns_taken: missionResults.turns_taken,
    damage_received: missionResults.damage_received,
    highest_combo: missionResults.highest_combo,
    optional_objective_met: missionResults.optional_objective_met
  }).from(missionResults)
    .where(eq(missionResults.user_id, userId))
    .orderBy(
      desc(missionResults.score),
      asc(missionResults.turns_taken),
      asc(missionResults.damage_received),
      asc(missionResults.attempt_id)
    );
};

export const userExists = async (userId, connection = db) => {
  const rows = await connection.select({ user_id: users.user_id })
    .from(users)
    .where(eq(users.user_id, userId))
    .limit(1);

  return rows.length > 0;
};

export const debitCredits = async (tx, userId, cost) => {
  const updated = await tx.update(users)
    .set({ credits: sql`${users.credits} - ${cost}` })
    .where(and(eq(users.user_id, userId), gte(users.credits, cost)))
    .returning({ credits: users.credits });

  if (updated.length === 0) {
    return null;
  }

  return updated[0].credits;
};
