import { publicUserFields, userSummarySortFields } from "../utilites/queryUtils.js";

export const validateUserQuery = (req, res, next) => {
  const { username, sortBy, order } = req.query;

  if (username !== undefined && (typeof username !== "string" || !username.trim())) {
    return res.status(400).json({ error: "username query parameter must be a non-empty string" });
  }

  if (sortBy && !userSummarySortFields.includes(sortBy)) {
    return res.status(400).json({
      error: "sortBy must be credits, gadgets, level or achievements"
    });
  }

  if (order && !["asc", "desc"].includes(order)) {
    return res.status(400).json({ error: "order must be asc or desc" });
  }

  if (order && !sortBy) {
    return res.status(400).json({ error: "order requires sortBy" });
  }

  next();
};

export const validateUsername = (req, res, next) => {
  if (typeof req.body?.username !== "string" || !req.body.username.trim()) {
    return res.status(400).json({ error: "username must be a non-empty string" });
  }

  next();
};

export const validateUpdateBody = (req, res, next) => {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({ error: "Only username may be updated" });
  }

  const bodyFields = Object.keys(req.body);

  if (bodyFields.length !== 1 || bodyFields[0] !== "username") {
    return res.status(400).json({ error: "Only username may be updated" });
  }

  next();
};

export const validateUserId = (req, res, next) => {
  if (typeof req.params.userId !== "string" || !req.params.userId.trim()) {
    return res.status(400).json({ error: "userId must be a non-empty string" });
  }

  next();
};


//Need understanding of this function. Can it be simplified?
export const validateUserFields = (req, res, next) => {
  const { fields } = req.query;

  if (fields === undefined) {
    return next();
  }

  if (typeof fields !== "string" || !fields.trim()) {
    return res.status(400).json({ error: "fields must be a comma-separated string" });
  }

  const requestedFields = fields.split(",").map((field) => field.trim());
  const unsupportedFields = requestedFields.filter((field) => {
    return !field || !publicUserFields.includes(field);
  });

  if (unsupportedFields.length > 0) {
    return res.status(400).json({
      error: "Unsupported fields requested",
      unsupportedFields
    });
  }

  req.userFields = [...new Set(requestedFields)];
  next();
};
