import { Router } from "express";
import { listSuits, showSuit } from "../controllers/suitController.js";
import { validateSuitId } from "../middleware/suitMiddleware.js";

const router = Router();

router.get("/", listSuits);
router.get("/:suitId", validateSuitId, showSuit);

export default router;
