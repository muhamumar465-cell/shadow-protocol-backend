import { isDatabaseBusy } from "../db/databaseErrors.js";

export const handleDatabaseError = (error, res, message) => {
  if (isDatabaseBusy(error)) {
    return res.set("Retry-After", "1").status(503).json({
      error: "Database is busy. Please try again."
    });
  }

  console.error(error);
  return res.status(500).json({ error: message });
};

// Express reaches this middleware when the JSON body cannot be parsed.
export const handleRequestError = (error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }
  next(error);
};
