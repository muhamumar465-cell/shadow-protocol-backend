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
