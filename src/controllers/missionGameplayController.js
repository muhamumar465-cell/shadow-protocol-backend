import { handleDatabaseError } from "../utilites/databaseUtils.js";
import {
  startTutorial, tutorialActions, pauseTutorial, resumeTutorial,
  getHubOnboarding, advanceHubOnboarding
} from "../services/missionGameplayService.js";

export const startTutorialMission = async (req, res) => {
  try {
    const result = await startTutorial(req.params.userId);

    if (result.status === "started") {
      res.status(201).json(result.tutorial);
    } else if (result.status === "not_found" || result.status === "user_not_found") {
      res.status(404).json({ error: result.status });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to start tutorial.");
  }
};

export const applyTutorialAction = async (req, res) => {
  try {
    const result = await tutorialActions(
      req.params.userId, req.body.attempt_id, req.body.turn_number, req.body.action
    );

    if (result.status === "action_applied") {
      res.status(200).json(result.tutorial);
    } else if (result.status === "not_found" || result.status === "user_not_found") {
      res.status(404).json({ error: result.status });
    } else if (result.status === "invalid_action") {
      res.status(400).json({ error: result.status, feedback: result.feedback });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to apply tutorial action.");
  }
};

export const pauseTutorialMission = async (req, res) => {
  try {
    const result = await pauseTutorial(req.params.userId, req.body.attempt_id);

    if (result.status === "paused") {
      res.status(200).json(result.tutorial);
    } else if (result.status === "not_found" || result.status === "user_not_found") {
      res.status(404).json({ error: result.status });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to pause tutorial.");
  }
};

export const resumeTutorialMission = async (req, res) => {
  try {
    const result = await resumeTutorial(req.params.userId, req.body.attempt_id);

    if (result.status === "resumed") {
      res.status(200).json(result.tutorial);
    } else if (result.status === "not_found" || result.status === "user_not_found") {
      res.status(404).json({ error: result.status });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to resume tutorial.");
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
