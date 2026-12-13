export const validateAbilityId = (req, res, next) => {
  const abilityId = Number(req.params.abilityId);

  if (!Number.isSafeInteger(abilityId) || abilityId < 1 || String(abilityId) !== req.params.abilityId) {
    return res.status(400).json({ error: "abilityId must be a positive integer" });
  }

  req.abilityId = abilityId;
  next();
};

export const validateAbilityQuery = (req, res, next) => {
  const branch = req.query.branch;
  const type = req.query.type;

  if (branch !== undefined && !["combat", "defence", "utility"].includes(branch)) {
    return res.status(400).json({ error: "branch must be combat, defence or utility" });
  }

  if (type !== undefined && !["active", "passive"].includes(type)) {
    return res.status(400).json({ error: "type must be active or passive" });
  }

  req.abilityQuery = { branch, type };
  next();
};

export const validatePlayerAbilityQuery = (req, res, next) => {
  const status = req.query.status;

  if (status !== undefined && !["locked", "available", "unlocked", "not_unlocked"].includes(status)) {
    return res.status(400).json({ error: "status must be locked, available, unlocked or not_unlocked" });
  }

  validateAbilityQuery(req, res, () => {
    req.abilityQuery.status = status;
    next();
  });
};

