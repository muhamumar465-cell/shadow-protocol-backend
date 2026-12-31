// Handles achievement listing and equipped title HTTP responses.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import {
  getAchievements,
  getPlayerAchievements,
  equipAchievementTitle
} from "../services/achievementService.js";

// Return the catalogue achievement list.
export const listAchievements = async (req, res) => {
  try {
    const achievements = await getAchievements();
    res.status(200).json(achievements);
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve achievements.");
  }
};

// Return earned achievements for one player, or 404 if the player is missing.
export const listPlayerAchievements = async (req, res) => {
  try {
    const achievements = await getPlayerAchievements(req.params.userId);
    if (achievements === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(achievements);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve player achievements.");
  }
};

// Ask the service to equip an earned title and send its result.
export const equipTitle = async (req, res) => {
  try {
    const result = await equipAchievementTitle(req.params.userId, req.achievementId);
    if (result.status === "equipped") {
      res.status(200).json({
        message: "Achievement equipped successfully",
        equipped_title_id: result.achievement.achievement_id,
        title: result.achievement.name
      });
    } else if (result.status === "user_not_found" || result.status === "achievement_not_found") {
      res.status(404).json({ error: result.status });
    } else if (result.status === "achievement_not_owned") {
      res.status(403).json({ error: result.status });
    } else {
      console.error("Unexpected equip achievement status:", result.status);
      res.status(500).json({ error: "Failed to equip achievement." });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to equip achievement.");
  }
};
