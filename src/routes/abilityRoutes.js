import { Router } from "express";
import { listAbilities, showAbility } from "../controllers/abilityController.js";
import { validateAbilityId, validateAbilityQuery } from "../middleware/abilityMiddleware.js";

const router = Router();

router.get("/", validateAbilityQuery, listAbilities);
router.get("/:abilityId", validateAbilityId, showAbility);

export default router;
