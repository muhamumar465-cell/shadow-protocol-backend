import { Router } from "express";
import { createUser, getAllUsers, getUserById, updateUser, deleteUser } from "../controllers/userController.js";
import { validateUserQuery, validateUsername, validateUpdateBody, validateUserId, validateUserFields } from "../middleware/userMiddleware.js";

const router = Router();

router.post("/", validateUsername, createUser);
router.get("/", validateUserQuery, getAllUsers);
router.get("/:userId", validateUserId, validateUserFields, getUserById);
router.patch("/:userId", validateUserId, validateUpdateBody, validateUsername, updateUser);
router.delete("/:userId", validateUserId, deleteUser);

export default router;
