import { parseInteger } from "../utils/validationUtils.js";

export const validateSuitId = (req, res, next) => {
  const suitId = parseInteger(req.params.suitId, 1);

  if (suitId === null) {
    return res.status(400).json({ error: "suitId must be a positive integer" });
  }

  req.suitId = suitId;
  next();
};
