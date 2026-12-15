import { parseInteger } from "../utils/validationUtils.js";

export const validateAchievementId = (req, res, next) => {
  const achievementId = parseInteger(req.params.achievementId, 1);

  if (achievementId === null) {
    return res.status(400).json({ error: "achievementId must be a positive integer" });
  }

  req.achievementId = achievementId;
  next();
};
