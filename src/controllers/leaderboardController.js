// Returns leaderboard service results over HTTP.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import { getPlayerLeaderboard, getMissionLeaderboard } from "../services/leaderboardService.js";

// Return the player ranking for the validated query.
export const playersLeaderboard = async (req, res) => {
  try {
    const result = await getPlayerLeaderboard(req.leaderboardQuery);
    res.status(200).json(result);
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve players' leaderboard.");
  }
};

// Return the ranking for one mission and difficulty.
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
