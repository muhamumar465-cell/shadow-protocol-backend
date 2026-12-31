// Validates user IDs, names, queries, and update bodies.
import { userSummarySortFields } from "../utils/requestUtils.js";

// Check user listing filters and sorting options before querying the database.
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

// Require a non-empty username string in the request body.
export const validateUsername = (req, res, next) => {
  if (!req.body || typeof req.body.username !== "string" || !req.body.username.trim()) {
    return res.status(400).json({ error: "username must be a non-empty string" });
  }

  next();
};

// Allow only the username field in a profile update.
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

// Require a non-empty user ID route parameter.
export const validateUserId = (req, res, next) => {
  if (typeof req.params.userId !== "string" || !req.params.userId.trim()) {
    return res.status(400).json({ error: "userId must be a non-empty string" });
  }

  next();
};



// Allow only supported public profile fields and attach the chosen field to the request.
export const validateUserFields = (req, res, next) => {
  const { field } = req.query;

  if(field === undefined){
    return next();
  }

  if (typeof field !== "string") {
    return res.status(400).json({ error: "field must be a string" });
  }

  const cleanField = field.trim();

  if (cleanField === "") {
    return res.status(400).json({ error: "field must not be empty" });
  }

  const allowedFields = ["level", "gadgets", "abilities", "achievements"];

  if (!allowedFields.includes(field)) {
    return res.status(400).json({
      error: "field must be level, gadgets, abilities, or achievements"
    });
  }

  req.userField = field;
  next();
};
