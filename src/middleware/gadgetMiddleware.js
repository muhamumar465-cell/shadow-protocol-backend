export const validateGadgetId = (req, res, next) => {
  const gadgetId = Number(req.params.gadgetId);

  if (!Number.isSafeInteger(gadgetId) || gadgetId <= 0 ||
      String(gadgetId) !== req.params.gadgetId) {
    return res.status(400).json({ error: "gadgetId must be a positive integer" });
  }

  req.gadgetId = gadgetId;
  next();
};
