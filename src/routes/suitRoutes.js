// Connects suit endpoints to validation and controllers.
import { Router } from "express";
import { listSuits, showSuit } from "../controllers/suitController.js";
import { validateSuitId } from "../middlewares/suitMiddleware.js";

const router = Router();

// Suit catalogue
router.get("/", listSuits);
router.get("/:suitId", validateSuitId, showSuit);

export default router;
