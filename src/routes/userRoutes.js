// Connects user, hub, loadout, and gameplay endpoints to their handlers.
import { Router } from "express";
import { createUser, getAllUsers, getUserById, updateUser, deleteUser, showUserStats } from "../controllers/userController.js";
import { validateUserQuery, validateUsername, validateUpdateBody, validateUserId, validateUserFields } from "../middlewares/userMiddleware.js";
import {
  validateMissionId, validateMissionStartBody, validateMissionActionBody, validateMissionAttemptBody
} from "../middlewares/missionMiddleware.js";
import { validateHubAdvanceBody, validateHubStep } from "../middlewares/hubOnboardingMiddleware.js";
import { listPlayerMissions, showPlayerMission } from "../controllers/missionController.js";
import {
  startMissionAttempt, applyMissionAction, pauseMissionAttempt, resumeMissionAttempt
} from "../controllers/missionGameplayController.js";
import { showHubOnboarding, advanceHubOnboardingStep } from "../controllers/hubOnboardingController.js";
import { listPlayerGadgets, buyGadget, improveGadget } from "../controllers/gadgetController.js";
import { validateGadgetId } from "../middlewares/gadgetMiddleware.js";
import { listPlayerSuits, buySuit, equipSuit } from "../controllers/suitController.js";
import { validateSuitId } from "../middlewares/suitMiddleware.js";
import { listPlayerAbilities, unlockAbility } from "../controllers/abilityController.js";
import { validateAbilityId, validatePlayerAbilityQuery } from "../middlewares/abilityMiddleware.js";

import { listPlayerAchievements, equipTitle } from "../controllers/achievementController.js";
import { validateAchievementId } from "../middlewares/achievementMiddleware.js";

const router = Router();

// User accounts
router.post("/", validateUsername, createUser);
router.get("/", validateUserQuery, getAllUsers);
router.get("/:userId", validateUserId, validateUserFields, getUserById);
router.patch("/:userId", validateUserId, validateUpdateBody, validateUsername, updateUser);
router.delete("/:userId", validateUserId, deleteUser);

// Mission progress
router.get("/:userId/missions", validateUserId, listPlayerMissions);
router.get("/:userId/missions/:missionId", validateUserId, validateMissionId, showPlayerMission);

// Mission attempts
router.post("/:userId/missions/:missionId/start", validateUserId, validateMissionId, validateMissionStartBody, startMissionAttempt);
router.post("/:userId/missions/:missionId/actions", validateUserId, validateMissionId, validateMissionActionBody, applyMissionAction);
router.post("/:userId/missions/:missionId/pause", validateUserId, validateMissionId, validateMissionAttemptBody, pauseMissionAttempt);
router.post("/:userId/missions/:missionId/resume", validateUserId, validateMissionId, validateMissionAttemptBody, resumeMissionAttempt);

// Hub onboarding
router.get("/:userId/hub-onboarding", validateUserId, showHubOnboarding);
router.get("/:userId/hub-onboarding/:step", validateUserId, validateHubStep, showHubOnboarding);
router.post("/:userId/hub-onboarding/advance", validateUserId, validateHubAdvanceBody, advanceHubOnboardingStep);

// Player stats
router.get("/:userId/stats", validateUserId, showUserStats);

// Player gadgets
router.get("/:userId/gadgets", validateUserId, listPlayerGadgets);
router.post("/:userId/gadgets/:gadgetId/purchase", validateUserId, validateGadgetId, buyGadget);
router.post("/:userId/gadgets/:gadgetId/upgrade", validateUserId, validateGadgetId, improveGadget);

// Player suits
router.get("/:userId/suits", validateUserId, listPlayerSuits);
router.post("/:userId/suits/:suitId/purchase", validateUserId, validateSuitId, buySuit);
router.put("/:userId/suits/:suitId/equip", validateUserId, validateSuitId, equipSuit);

// Player abilities
router.get("/:userId/abilities", validateUserId, validatePlayerAbilityQuery, listPlayerAbilities);
router.post("/:userId/abilities/:abilityId/unlock", validateUserId, validateAbilityId, unlockAbility);

// Player achievements and titles
router.get("/:userId/achievements", validateUserId, listPlayerAchievements);
router.put("/:userId/achievements/:achievementId/equip", validateUserId, validateAchievementId, equipTitle);

export default router;
