import { handleDatabaseError } from "../middlewares/errorHandler.js";
import { getPlayerLeaderboard, getMissionLeaderboard } from "../services/leaderboardService.js";

export const playersLeaderboard = async (req, res) => {
  try {
    const result = await getPlayerLeaderboard(req.leaderboardQuery);
    res.status(200).json(result);
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve players' leaderboard.");
  }
};

export const missionsLeaderboard = async (req, res) => {
  try {
    const result = await getMissionLeaderboard(req.leaderboardQuery);
    if (result === null) {
      res.status(404).json({ error: "Mission not found." });
    } else {
      res.status(200).json(result);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve mission leaderboard.");
  }
};
