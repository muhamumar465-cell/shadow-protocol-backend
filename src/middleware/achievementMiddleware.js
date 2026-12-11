 export const validateAchievementId = (req, res, next) => {
  const achievementId = Number(req.params.achievementId);

  if (!Number.isSafeInteger(achievementId) || achievementId <= 0 ||
      String(achievementId) !== req.params.achievementId) {
    return res.status(400).json({ error: "achievementId must be a positive integer" });
  }

  req.achievementId = achievementId;
  next();
};
