import { handleDatabaseError } from "../middlewares/errorHandler.js";
import {
  startMission, missionActions, pauseMission, resumeMission
} from "../services/missionGameplay/missionGameplayService.js";
import { getHubOnboarding, advanceHubOnboarding } from "../services/hubOnboardingService.js";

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

export const showHubOnboarding = async (req, res) => {
  try {
    const result = await getHubOnboarding(req.params.userId, req.hubStep);

    if (result.status === "found") {
      res.status(200).json(result.onboarding);
    } else if (result.status === "user_not_found") {
      res.status(404).json({ error: result.status });
    } else if (result.status === "invalid_step") {
      res.status(400).json({ error: result.status });
    } else if (result.status === "not_implemented") {
      res.status(501).json({ error: "Hub onboarding is not implemented yet." });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve hub onboarding.");
  }
};

export const advanceHubOnboardingStep = async (req, res) => {
  try {
    const result = await advanceHubOnboarding(req.params.userId, req.body.expected_step);

    if (result.status === "advanced" || result.status === "completed") {
      res.status(200).json(result.onboarding);
    } else if (result.status === "user_not_found") {
      res.status(404).json({ error: result.status });
    } else if (result.status === "not_implemented") {
      res.status(501).json({ error: "Hub onboarding is not implemented yet." });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to advance hub onboarding.");
  }
};
