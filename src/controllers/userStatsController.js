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
    console.error(error);
    res.status(500).json({ error: "Failed to retrieve user statistics." });
  }
};
