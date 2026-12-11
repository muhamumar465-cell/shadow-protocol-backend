export const validateSuitId = (req, res, next) => {
  const suitId = Number(req.params.suitId);

  if (!Number.isSafeInteger(suitId) || suitId < 1 || String(suitId) !== req.params.suitId) {
    return res.status(400).json({ error: "suitId must be a positive integer" });
  }

  req.suitId = suitId;
  next();
};
