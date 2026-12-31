// Validates achievement route parameters and request bodies.
import { parseInteger } from "../utils/requestUtils.js";

// Parse a positive achievement ID before the controller runs.
export const validateAchievementId = (req, res, next) => {
  const achievementId = parseInteger(req.params.achievementId, 1);

  if (achievementId === null) {
    return res.status(400).json({ error: "achievementId must be a positive integer" });
  }

  req.achievementId = achievementId;
  next();
};
