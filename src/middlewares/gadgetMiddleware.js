// Validates gadget route parameters.
import { parseInteger } from "../utils/requestUtils.js";

// Parse a positive gadget ID before a gadget request reaches its controller.
export const validateGadgetId = (req, res, next) => {
  const gadgetId = parseInteger(req.params.gadgetId, 1);

  if (gadgetId === null) {
    return res.status(400).json({ error: "gadgetId must be a positive integer" });
  }

  req.gadgetId = gadgetId;
  next();
};
