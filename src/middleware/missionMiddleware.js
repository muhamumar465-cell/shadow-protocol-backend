export const validateMissionId = (req, res, next) => {
  const missionId = Number(req.params.missionId);
  if(typeof missionId !== 'number' || isNaN(missionId)) {
    return res.status(400).json({ error: "missionId must be a number" });
  }

  if (!Number.isSafeInteger(missionId) || missionId < 0 ||
      String(missionId) !== req.params.missionId) {
    return res.status(400).json({ error: "missionId must be a non-negative integer" });
  }

  req.missionId = missionId;
  next();
};

export const validateTutorialStartBody = (req, res, next) => {
  if (req.body !== undefined &&
      (req.body === null || typeof req.body !== "object" ||
       Array.isArray(req.body) || Object.keys(req.body).length > 0)) {
    return res.status(400).json({ error: "Tutorial start does not accept request fields." });
  }

  next();
};

export const validateTutorialActionBody = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Tutorial action requires attempt_id, turn_number, and action." });
  }

  const fields = Object.keys(body);
  if (fields.length !== 3 || !["attempt_id", "turn_number", "action"].every((field) => fields.includes(field))) {
    return res.status(400).json({ error: "Tutorial action accepts only attempt_id, turn_number, and action." });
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

  next();
};

export const validateTutorialAttemptBody = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).length !== 1 || typeof body.attempt_id !== "string" ||
      !body.attempt_id.trim()) {
    return res.status(400).json({ error: "Request requires only a non-empty attempt_id." });
  }

  next();
};

export const validateHubAdvanceBody = (req, res, next) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      !Number.isSafeInteger(body.expected_step) || body.expected_step < 0) {
    return res.status(400).json({ error: "Request requires only a non-negative expected_step." });
  }

  next();
};

export const validateHubStep = (req, res, next) => {
  const step = Number(req.params.step);
  if (!Number.isInteger(step) || step < 0 || step > 6 ||
      String(step) !== req.params.step) {
    return res.status(400).json({ error: "step must be an integer from 0 to 6." });
  }

  req.hubStep = step;
  next();
};
