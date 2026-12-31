// Validates hub guide steps and advance requests.
import { parseInteger } from "../utils/requestUtils.js";

// Require a body containing only a non-negative expected_step.
export const validateHubAdvanceBody = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).length !== 1 || !Number.isSafeInteger(body.expected_step) || body.expected_step < 0) {
    return res.status(400).json({ error: "Request requires only a non-negative expected_step." });
  }
  next();
};

// Parse a hub step from 0 to 6 and attach it to the request.
export const validateHubStep = (req, res, next) => {
  const step = parseInteger(req.params.step, 0);
  if (step === null || step > 6) {
    return res.status(400).json({ error: "step must be an integer from 0 to 6." });
  }
  req.hubStep = step;
  next();
};
