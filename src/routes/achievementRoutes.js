import { Router } from "express";
import { listAchievements, listPlayerAchievements, equipTitle } from "../controllers/achievementController.js";
import { validateUserId } from "../middleware/userMiddleware.js";
import { validateAchievementId } from "../middleware/achievementMiddleware.js";

const router = Router();

router.get("/achievements", listAchievements);
router.get("/users/:userId/achievements", validateUserId, listPlayerAchievements);
router.put("/users/:userId/achievements/:achievementId/equip", validateUserId, validateAchievementId, equipTitle);

export default router;
