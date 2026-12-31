// Handles mission catalogue and player progress HTTP responses.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import {
  getMissions, getMissionById, getPlayerMissions, getPlayerMissionById
} from "../services/missionService.js";

// Return the mission catalogue.
export const listMissions = async (req, res) => {
  try {
    const missions = await getMissions();
    res.status(200).json(missions);
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve missions.");
  }
};

// Return one catalogue mission, or 404 when absent.
export const showMission = async (req, res) => {
  try {
    const mission = await getMissionById(req.missionId);

    if (!mission) {
      res.status(404).json({ error: "Mission not found." });
    } else {
      res.status(200).json(mission);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve mission.");
  }
};

// Return catalogue missions with this player's progress.
export const listPlayerMissions = async (req, res) => {
  try {
    const progression = await getPlayerMissions(req.params.userId);

    if (progression === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(progression);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve player missions.");
  }
};

// Return one mission's progress, results, and current attempt.
export const showPlayerMission = async (req, res) => {
  try {
    const result = await getPlayerMissionById(req.params.userId, req.missionId);

    if (result.status === "user_not_found") {
      res.status(404).json({ error: "User not found." });
    } else if (result.status === "mission_not_found") {
      res.status(404).json({ error: "Mission not found." });
    } else {
      res.status(200).json(result.mission);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve player mission.");
  }
};
