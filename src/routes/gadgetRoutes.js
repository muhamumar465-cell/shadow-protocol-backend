import { Router } from "express";
import { listGadgets, showGadget } from "../controllers/gadgetController.js";
import { validateGadgetId } from "../middleware/gadgetMiddleware.js";

const router = Router();
router.get("/", listGadgets);
router.get("/:gadgetId", validateGadgetId, showGadget);

export default router;
