import {
  getMissions, getMissionById, getPlayerMissions, getPlayerMissionById
} from "../services/missionService.js";

export const listMissions = async (req, res) => {
  try {
    const missions = await getMissions();
    res.status(200).json(missions);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to retrieve missions." });
  }
};

export const showMission = async (req, res) => {
  try {
    const mission = await getMissionById(req.missionId);

    if (!mission) {
      res.status(404).json({ error: "Mission not found." });
    } else {
      res.status(200).json(mission);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to retrieve mission." });
  }
};

export const listPlayerMissions = async (req, res) => {
  try {
    const progression = await getPlayerMissions(req.params.userId);

    if (progression === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(progression);
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to retrieve player missions." });
  }
};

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
    console.error(error);
    res.status(500).json({ error: "Failed to retrieve player mission." });
  }
};
