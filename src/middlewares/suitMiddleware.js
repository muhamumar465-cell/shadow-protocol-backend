// Validates suit route parameters.
import { parseInteger } from "../utils/requestUtils.js";

// Parse a positive suit ID before a suit request reaches its controller.
export const validateSuitId = (req, res, next) => {
  const suitId = parseInteger(req.params.suitId, 1);

  if (suitId === null) {
    return res.status(400).json({ error: "suitId must be a positive integer" });
  }

  req.suitId = suitId;
  next();
};
