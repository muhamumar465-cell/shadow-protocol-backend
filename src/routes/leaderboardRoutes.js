import { Router } from "express";
import { playersLeaderboard, missionsLeaderboard } from "../controllers/leaderboardController.js";
import { validateMissionId } from "../middleware/missionMiddleware.js";
import { validatePlayerLeaderboardQuery, validateMissionLeaderboardQuery } from "../middleware/leaderboardMiddleware.js";

const router = Router();

router.get("/players", validatePlayerLeaderboardQuery, playersLeaderboard);
router.get("/missions/:missionId", validateMissionId, validateMissionLeaderboardQuery, missionsLeaderboard);

export default router;
