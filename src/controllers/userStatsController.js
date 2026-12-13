import { handleDatabaseError } from "../utilites/databaseUtils.js";
import { getUserStats } from "../services/userStatsService.js";

export const showUserStats = async (req, res) => {
  try {
    const stats = await getUserStats(req.params.userId);
    if (stats === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(stats);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve user statistics.");
  }
};
