import { Router } from "express";
import { createUser, getAllUsers, getUserById, updateUser, deleteUser } from "../controllers/userController.js";
import { validateUserQuery, validateUsername, validateUpdateBody, validateUserId, validateUserFields } from "../middleware/userMiddleware.js";
import {
  validateMissionId, validateTutorialStartBody, validateTutorialActionBody, validateTutorialAttemptBody,
  validateHubAdvanceBody, validateHubStep
} from "../middleware/missionMiddleware.js";
import { listPlayerMissions, showPlayerMission } from "../controllers/missionController.js";
import {
  startTutorialMission, applyTutorialAction, pauseTutorialMission, resumeTutorialMission,
  showHubOnboarding, advanceHubOnboardingStep
} from "../controllers/missionGameplayController.js";
import { listPlayerGadgets, buyGadget, improveGadget } from "../controllers/gadgetController.js";
import { validateGadgetId } from "../middleware/gadgetMiddleware.js";
import { showUserStats } from "../controllers/userStatsController.js";
import { listPlayerSuits, buySuit, equipSuit } from "../controllers/suitController.js";
import { validateSuitId } from "../middleware/suitMiddleware.js";
import { listPlayerAbilities, unlockAbility } from "../controllers/abilityController.js";
import { validateAbilityId, validatePlayerAbilityQuery } from "../middleware/abilityMiddleware.js";

const router = Router();

router.post("/", validateUsername, createUser);
router.get("/", validateUserQuery, getAllUsers);
router.get("/:userId", validateUserId, validateUserFields, getUserById);

router.get("/:userId/missions", validateUserId, listPlayerMissions);
router.get("/:userId/missions/:missionId", validateUserId, validateMissionId, showPlayerMission);
router.post("/:userId/missions/0/start", validateUserId, validateTutorialStartBody, startTutorialMission);
router.post("/:userId/missions/0/actions", validateUserId, validateTutorialActionBody, applyTutorialAction);
router.post("/:userId/missions/0/pause", validateUserId, validateTutorialAttemptBody, pauseTutorialMission);
router.post("/:userId/missions/0/resume", validateUserId, validateTutorialAttemptBody, resumeTutorialMission);
router.get("/:userId/hub-onboarding", validateUserId, showHubOnboarding);
router.get("/:userId/hub-onboarding/:step", validateUserId, validateHubStep, showHubOnboarding);
router.post("/:userId/hub-onboarding/advance", validateUserId, validateHubAdvanceBody, advanceHubOnboardingStep);
router.get("/:userId/stats", validateUserId, showUserStats);
router.get("/:userId/gadgets", validateUserId, listPlayerGadgets);
router.post("/:userId/gadgets/:gadgetId/purchase", validateUserId, validateGadgetId, buyGadget);
router.post("/:userId/gadgets/:gadgetId/upgrade", validateUserId, validateGadgetId, improveGadget);

router.get("/:userId/suits", validateUserId, listPlayerSuits);
router.post("/:userId/suits/:suitId/purchase", validateUserId, validateSuitId, buySuit);
router.put("/:userId/suits/:suitId/equip", validateUserId, validateSuitId, equipSuit);

router.get("/:userId/abilities", validateUserId, validatePlayerAbilityQuery, listPlayerAbilities);
router.post("/:userId/abilities/:abilityId/unlock", validateUserId, validateAbilityId, unlockAbility);

router.patch("/:userId", validateUserId, validateUpdateBody, validateUsername, updateUser);
router.delete("/:userId", validateUserId, deleteUser);

export default router;
