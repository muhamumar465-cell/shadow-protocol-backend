// Connects gadget endpoints to validation and controllers.
import { Router } from "express";
import { listGadgets, showGadget } from "../controllers/gadgetController.js";
import { validateGadgetId } from "../middlewares/gadgetMiddleware.js";

const router = Router();

// Gadget catalogue
router.get("/", listGadgets);
router.get("/:gadgetId", validateGadgetId, showGadget);

export default router;
