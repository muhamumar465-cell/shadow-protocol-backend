// Connects leaderboard endpoints to validation and controllers.
import { Router } from "express";
import { playersLeaderboard, missionsLeaderboard } from "../controllers/leaderboardController.js";
import { validateMissionId } from "../middlewares/missionMiddleware.js";
import { validatePlayerLeaderboardQuery, validateMissionLeaderboardQuery } from "../middlewares/leaderboardMiddleware.js";

const router = Router();

// Player leaderboard
router.get("/players", validatePlayerLeaderboardQuery, playersLeaderboard);

// Mission leaderboards
router.get("/missions/:missionId", validateMissionId, validateMissionLeaderboardQuery, missionsLeaderboard);

export default router;
