import { parseInteger } from "../utils/validationUtils.js";

export const validateMissionId = (req, res, next) => {
  const missionId = parseInteger(req.params.missionId, 0);
  if (missionId === null || missionId < 0 || missionId > 8) {
    return res.status(400).json({ error: "missionId must be an integer from 1 to 8." });
  }
  req.missionId = missionId;
  next();
};

export const validateMissionStartBody = (req, res, next) => {
  const body = req.body;
  if (req.missionId === 0) {
    if (body !== undefined && (body === null || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length > 0)) {
      return res.status(400).json({ error: "Mission 0 start does not accept request fields." });
    }
    return next();
  }

  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length !== 1 ||
      !["easy", "normal", "hard"].includes(body.difficulty)) {
    return res.status(400).json({ error: "Campaign mission start requires only a valid difficulty." });
  }
  next();
};

export const validateMissionActionBody = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Mission action requires attempt_id, turn_number, and action." });
  }
  const fields = Object.keys(body);
  const requiredFields = ["attempt_id", "turn_number", "action"];
  const allowedFields = req.missionId === 0 ? requiredFields : [...requiredFields, "target_id"];
  if (!requiredFields.every(field => fields.includes(field)) || fields.some(field => !allowedFields.includes(field))) {
    const error = req.missionId === 0
      ? "Mission action accepts only attempt_id, turn_number, and action."
      : "Mission action accepts only attempt_id, turn_number, action, and optional target_id.";
    return res.status(400).json({ error });
  }
  if (typeof body.attempt_id !== "string" || !body.attempt_id.trim()) {
    return res.status(400).json({ error: "attempt_id must be a non-empty string." });
  }
  if (!Number.isSafeInteger(body.turn_number) || body.turn_number < 0) {
    return res.status(400).json({ error: "turn_number must be a non-negative integer." });
  }
  if (typeof body.action !== "string" || !body.action.trim()) {
    return res.status(400).json({ error: "action must be a non-empty string." });
  }
  if (Object.hasOwn(body, "target_id") && (typeof body.target_id !== "string" || !body.target_id.trim())) {
    return res.status(400).json({ error: "target_id must be a non-empty string." });
  }
  next();
};

export const validateMissionAttemptBody = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).length !== 1 || typeof body.attempt_id !== "string" || !body.attempt_id.trim()) {
    return res.status(400).json({ error: "Request requires only a non-empty attempt_id." });
  }
  next();
};

export const validateHubAdvanceBody = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).length !== 1 || !Number.isSafeInteger(body.expected_step) || body.expected_step < 0) {
    return res.status(400).json({ error: "Request requires only a non-negative expected_step." });
  }
  next();
};

export const validateHubStep = (req, res, next) => {
  const step = parseInteger(req.params.step, 0);
  if (step === null || step > 6) {
    return res.status(400).json({ error: "step must be an integer from 0 to 6." });
  }
  req.hubStep = step;
  next();
};
