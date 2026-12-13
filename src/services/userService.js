import { randomUUID } from "node:crypto";
import { eq, and, ne, count, countDistinct } from "drizzle-orm";
import { db } from "../db/connection.js";
import {
    users,
    missions,
    playerMissions,
    gadgets,
    playerGadgets,
    suits,
    playerSuits,
    playerAchievements
} from "../db/schema.js";
import { publicUserFields } from "../utilites/queryUtils.js";
import { calculateLevel } from "../utilites/progressionUtils.js";

// Shared user fields and response helpers
const userColumns = {
    user_id: users.user_id,
    username: users.username,
    credits: users.credits,
    xp: users.xp,
    ability_points: users.ability_points,
    equipped_suit_id: users.equipped_suit_id,
    equipped_title_id: users.equipped_title_id
};

const buildUserProfile = async (user, fields) => {
    const response = {};

    for (const field of fields) {
        if (field === "level") {
            response.level = calculateLevel(user.xp);
        } else if (field === "gadgets") {
            response.gadgets = await db.select({
                gadget_id: gadgets.gadget_id,
                name: gadgets.name,
                upgrade_level: playerGadgets.upgrade_level
            }).from(playerGadgets)
              .innerJoin(gadgets, eq(playerGadgets.gadget_id, gadgets.gadget_id))
              .where(eq(playerGadgets.user_id, user.user_id));
        } else if (field === "achievements") {
            const achievementResult = await db.select({
                total: count(playerAchievements.achievement_id)
            }).from(playerAchievements)
              .where(eq(playerAchievements.user_id, user.user_id));

            response.achievements = achievementResult[0].total;
        } else {
            response[field] = user[field];
        }
    }

    return response;
};

// CREATE
export const createUserAccount = async (username) => {
    const result = await db.transaction(async (tx) => {
        const existingUser = await tx.select({ user_id: users.user_id })
            .from(users)
            .where(eq(users.username, username))
            .limit(1);

        if (existingUser.length > 0) {
            return { status: "duplicate" };
        }

        const defaultSuit = await tx.select({ suit_id: suits.suit_id })
            .from(suits)
            .where(eq(suits.suit_code, "original_suit"))
            .limit(1);

        if (defaultSuit.length === 0) {
            throw new Error("Original Suit catalogue record is missing.");
        }

        const userId = randomUUID();
        const acquiredAt = new Date().toISOString();

        const createdUsers = await tx.insert(users).values({
            user_id: userId,
            username: username,
            credits: 0,
            xp: 0,
            ability_points: 0,
            equipped_suit_id: defaultSuit[0].suit_id,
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

        const defaultGadget = await tx.select({ gadget_id: gadgets.gadget_id })
            .from(gadgets)
            .where(eq(gadgets.gadget_code, "tether_launcher"))
            .limit(1);

        if (defaultGadget.length === 0) {
            throw new Error("Tether Launcher catalogue record is missing.");
        }

        await tx.insert(playerGadgets).values({
            user_id: userId,
            gadget_id: defaultGadget[0].gadget_id,
            upgrade_level: 0
        });

        await tx.insert(playerSuits).values({
            user_id: userId,
            suit_id: defaultSuit[0].suit_id,
            acquired_at: acquiredAt
        });

        const tutorialMission = await tx.select({ mission_id: missions.mission_id })
            .from(missions)
            .where(eq(missions.mission_id, 0))
            .limit(1);

        if (tutorialMission.length === 0) {
            throw new Error("Tutorial mission catalogue record is missing.");
        }

        await tx.insert(playerMissions).values({
            user_id: userId,
            mission_id: tutorialMission[0].mission_id,
            completion_count: 0,
            attempt_status: "available",
            attempt_id: null,
            difficulty: null,
            checkpoint_number: 0,
            active_state: null,
            recovery_state: null,
            optional_bonus_claimed: 0
        });

        return { status: "created", user: createdUsers[0] };
    });

    return result;
};

// READ
export const getUsers = async (username, sortBy, order) => {
    let usernameCondition;

    if (username) {
        usernameCondition = eq(users.username, username);
    }

    const result = await db.select({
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

export const findUserById = async (userId, requestedFields) => {
    const result = await db.select(userColumns)
      .from(users)
      .where(eq(users.user_id, userId))
      .limit(1);

    if (result.length === 0) {
        return null;
    }

    const fields = requestedFields || publicUserFields;
    return buildUserProfile(result[0], fields);
};

// UPDATE
export const updateUsername = async (userId, username) => {
    return db.transaction(async (tx) => {
        const existingUser = await tx.select({ user_id: users.user_id })
            .from(users)
            .where(eq(users.user_id, userId))
            .limit(1);

        if (existingUser.length === 0) {
            return { status: "not_found" };
        }

        const duplicateUsername = await tx.select({ user_id: users.user_id })
            .from(users)
            .where(and(eq(users.username, username), ne(users.user_id, userId)))
            .limit(1);

        if (duplicateUsername.length > 0) {
            return { status: "duplicate" };
        }

        const updatedUsers = await tx.update(users)
            .set({ username })
            .where(eq(users.user_id, userId))
            .returning({
                user_id: users.user_id,
                username: users.username,
                credits: users.credits,
                xp: users.xp,
                ability_points: users.ability_points
            });

        return { status: "updated", user: updatedUsers[0] };
    });
};

// DELETE
export const deleteUserById = async (userId) => {
    return db.transaction(async (tx) => {
        const existingUser = await tx.select({ user_id: users.user_id })
            .from(users)
            .where(eq(users.user_id, userId))
            .limit(1);

        if (existingUser.length === 0) {
            return false;
        }

        await tx.delete(users).where(eq(users.user_id, userId));
        return true;
    });
};
