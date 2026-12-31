// Handles mission start, action, pause, and resume HTTP responses.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import {
  startMission, missionActions, pauseMission, resumeMission
} from "../services/missionGameplay/missionGameplayService.js";

// Pass the validated start request to gameplay and send the new attempt.
export const startMissionAttempt = async (req, res) => {
  try {
    const result = await startMission(req.params.userId, req.missionId, req.body?.difficulty ?? null);
    if (result.status === "started") res.status(201).json(result.mission);
    else if (result.status === "user_not_found") res.status(404).json({ error: result.status });
    else res.status(409).json({ error: result.status });
  } catch (error) {
    handleDatabaseError(error, res, "Failed to start mission.");
  }
};

// Apply one validated turn; rejected actions include the saved state for retry when available.
export const applyMissionAction = async (req, res) => {
  try {
    const result = await missionActions(req.params.userId, req.missionId, req.body.attempt_id, req.body.turn_number, req.body.action, req.body.target_id);
    const recovery = result.tutorial ?? result.mission;
    if (result.status === "action_applied" || result.status === "mission_completed") res.status(200).json(result.mission ?? result.tutorial);
    else if (result.status === "not_found" || result.status === "user_not_found") res.status(404).json({ error: result.status });
    else if (result.status === "invalid_action") res.status(400).json({ error: result.status, feedback: result.feedback, ...recovery });
    else if (result.status === "not_implemented") res.status(501).json({ error: "Mission gameplay is not implemented yet.", ...recovery });
    else res.status(409).json({ error: result.status, ...recovery });
  } catch (error) {
    handleDatabaseError(error, res, "Failed to apply mission action.");
  }
};

// Pause the matching active attempt and return its saved state.
export const pauseMissionAttempt = async (req, res) => {
  try {
    const result = await pauseMission(req.params.userId, req.missionId, req.body.attempt_id);
    if (result.status === "paused") res.status(200).json(result.mission);
    else if (result.status === "not_found" || result.status === "user_not_found") res.status(404).json({ error: result.status });
    else res.status(409).json({ error: result.status });
  } catch (error) {
    handleDatabaseError(error, res, "Failed to pause mission.");
  }
};

// Resume the matching paused attempt and return its saved state.
export const resumeMissionAttempt = async (req, res) => {
  try {
    const result = await resumeMission(req.params.userId, req.missionId, req.body.attempt_id);
    if (result.status === "resumed") res.status(200).json(result.mission);
    else if (result.status === "not_found" || result.status === "user_not_found") res.status(404).json({ error: result.status });
    else res.status(409).json({ error: result.status });
  } catch (error) {
    handleDatabaseError(error, res, "Failed to resume mission.");
  }
};
