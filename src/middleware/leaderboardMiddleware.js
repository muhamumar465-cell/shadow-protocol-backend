const positiveInteger = (value) =>
  typeof value === "string" && /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value));

const nonNegativeInteger = (value) =>
  typeof value === "string" && /^(0|[1-9]\d*)$/.test(value) && Number.isSafeInteger(Number(value));

export const validatePlayerLeaderboardQuery = (req, res, next) => {
  const { sortBy = "level", order = "desc", limit = "10" } = req.query;

  if (!["level", "achievements"].includes(sortBy)) {
    return res.status(400).json({ error: "sortBy must be level or achievements" });
  }
  if (!["asc", "desc"].includes(order)) {
    return res.status(400).json({ error: "order must be asc or desc" });
  }
  if (!positiveInteger(limit)) {
    return res.status(400).json({ error: "limit must be a positive integer" });
  }

  req.leaderboardQuery = { sortBy, order, limit: Number(limit) };
  next();
};

export const validateMissionLeaderboardQuery = (req, res, next) => {
  const { difficulty = "normal", limit = "10", offset = "0" } = req.query;

  if (!["easy", "normal", "hard"].includes(difficulty)) {
    return res.status(400).json({ error: "difficulty must be easy, normal or hard" });
  }
  if (!positiveInteger(limit)) {
    return res.status(400).json({ error: "limit must be a positive integer" });
  }
  if (!nonNegativeInteger(offset)) {
    return res.status(400).json({ error: "offset must be a non-negative integer" });
  }

  req.leaderboardQuery = {
    missionId: req.missionId,
    difficulty,
    limit: Number(limit),
    offset: Number(offset)
  };
  next();
};
