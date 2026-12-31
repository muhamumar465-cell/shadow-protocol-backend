// Translates ability service results into HTTP responses.
import { handleDatabaseError } from "../middlewares/errorHandler.js";
import {
  getAbilities, getAbilityById, getPlayerAbilities, unlockPlayerAbility
} from "../services/abilityService.js";

// Read filtered catalogue abilities and return them as JSON.
export const listAbilities = async (req, res) => {
  try {
    const abilities = await getAbilities(req.abilityQuery.branch, req.abilityQuery.type);
    res.status(200).json(abilities);
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve abilities.");
  }
};

// Read one catalogue ability and send 404 when its ID is missing.
export const showAbility = async (req, res) => {
  try {
    const ability = await getAbilityById(req.abilityId);
    if (ability === null) {
      res.status(404).json({ error: "Ability not found." });
    } else {
      res.status(200).json(ability);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve ability.");
  }
};

// Return this player's unlock status and blockers for each requested ability.
export const listPlayerAbilities = async (req, res) => {
  try {
    const player = await getPlayerAbilities(
      req.params.userId,
      req.abilityQuery.branch,
      req.abilityQuery.type,
      req.abilityQuery.status
    );
    if (player === null) {
      res.status(404).json({ error: "User not found." });
    } else {
      res.status(200).json(player);
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to retrieve player abilities.");
  }
};

// Run the ability unlock service and translate its outcome into an HTTP status.
export const unlockAbility = async (req, res) => {
  try {
    const result = await unlockPlayerAbility(req.params.userId, req.abilityId);
    if (result.status === "unlocked") {
      res.status(201).json({
        ability: result.ability,
        level: result.level,
        ability_points: result.ability_points,
        achievements_unlocked: result.achievements_unlocked
      });
    } else if (result.status === "user_not_found" || result.status === "ability_not_found") {
      res.status(404).json({ error: result.status });
    } else {
      res.status(409).json({ error: result.status });
    }
  } catch (error) {
    handleDatabaseError(error, res, "Failed to unlock ability.");
  }
};
