// Handles hub guide reads and step advances over HTTP.
// HTTP responses for reading and advancing the player's hub guide.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import { getHubOnboarding, advanceHubOnboarding } from "../services/hubOnboardingService.js";

// Read the saved or requested hub step and return its content.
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

// Advance the saved hub step when the submitted expected step still matches.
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
