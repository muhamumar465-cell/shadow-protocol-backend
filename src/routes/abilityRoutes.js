// Connects ability endpoints to validation and controllers.
import { Router } from "express";
import { listAbilities, showAbility } from "../controllers/abilityController.js";
import { validateAbilityId, validateAbilityQuery } from "../middlewares/abilityMiddleware.js";

const router = Router();

// Ability catalogue
router.get("/", validateAbilityQuery, listAbilities);
router.get("/:abilityId", validateAbilityId, showAbility);

export default router;
