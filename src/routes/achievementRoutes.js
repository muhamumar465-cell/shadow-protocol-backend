// Connects achievement endpoints to validation and controllers.
import { Router } from "express";
import { listAchievements } from "../controllers/achievementController.js";

const router = Router();

// Achievement catalogue
router.get("/", listAchievements);

export default router;
