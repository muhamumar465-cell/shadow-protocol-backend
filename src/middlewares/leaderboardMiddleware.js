// Validates leaderboard query values.
import { parseInteger } from "../utils/requestUtils.js";

// Validate the player ranking field, direction, and limit.
export const validatePlayerLeaderboardQuery = (req, res, next) => {
  const { sortBy = "level", order = "desc", limit = "10" } = req.query;

  if (!["level", "achievements"].includes(sortBy)) {
    return res.status(400).json({ error: "sortBy must be level or achievements" });
  }
  if (!["asc", "desc"].includes(order)) {
    return res.status(400).json({ error: "order must be asc or desc" });
  }
  const parsedLimit = parseInteger(limit, 1);
  if (parsedLimit === null) {
    return res.status(400).json({ error: "limit must be a positive integer" });
  }

  req.leaderboardQuery = { sortBy, order, limit: parsedLimit };
  next();
};

// Validate mission ranking difficulty and pagination; the route already parsed the mission ID.
export const validateMissionLeaderboardQuery = (req, res, next) => {
  const { difficulty = "normal", limit = "10", offset = "0" } = req.query;

  if (!["easy", "normal", "hard"].includes(difficulty)) {
    return res.status(400).json({ error: "difficulty must be easy, normal or hard" });
  }
  const parsedLimit = parseInteger(limit, 1);
  if (parsedLimit === null) {
    return res.status(400).json({ error: "limit must be a positive integer" });
  }
  const parsedOffset = parseInteger(offset, 0);
  if (parsedOffset === null) {
    return res.status(400).json({ error: "offset must be a non-negative integer" });
  }

  req.leaderboardQuery = {
    missionId: req.missionId,
    difficulty,
    limit: parsedLimit,
    offset: parsedOffset
  };
  next();
};
