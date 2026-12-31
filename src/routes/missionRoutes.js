// Connects mission catalogue endpoints to validation and controllers.
import { Router } from "express";
import { listMissions, showMission } from "../controllers/missionController.js";
import { validateMissionId } from "../middlewares/missionMiddleware.js";

const router = Router();

// Mission catalogue
router.get("/", listMissions);
router.get("/:missionId", validateMissionId, showMission);

export default router;
