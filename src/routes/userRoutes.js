import { Router } from "express";
import { createUser, getAllUsers, getUserById, updateUser, deleteUser } from "../controllers/userController.js";
import { validateUserQuery, validateUsername, validateUpdateBody, validateUserId, validateUserFields } from "../middleware/userMiddleware.js";
import { validateMissionId } from "../middleware/missionMiddleware.js";
import { listPlayerMissions, showPlayerMission } from "../controllers/missionController.js";
import { listPlayerGadgets, buyGadget, improveGadget } from "../controllers/gadgetController.js";
import { validateGadgetId } from "../middleware/gadgetMiddleware.js";
import { showUserStats } from "../controllers/userStatsController.js";

const router = Router();

router.post("/", validateUsername, createUser);
router.get("/", validateUserQuery, getAllUsers);
router.get("/:userId", validateUserId, validateUserFields, getUserById);
router.get("/:userId/missions", validateUserId, listPlayerMissions);
router.get("/:userId/missions/:missionId", validateUserId, validateMissionId, showPlayerMission);
router.get("/:userId/stats", validateUserId, showUserStats);
router.get("/:userId/gadgets", validateUserId, listPlayerGadgets);
router.post("/:userId/gadgets/:gadgetId/purchase", validateUserId, validateGadgetId, buyGadget);
router.post("/:userId/gadgets/:gadgetId/upgrade", validateUserId, validateGadgetId, improveGadget);
router.patch("/:userId", validateUserId, validateUpdateBody, validateUsername, updateUser);
router.delete("/:userId", validateUserId, deleteUser);

export default router;
