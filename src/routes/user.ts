import { Router } from "express";
import {
  deleteUserById,
  getUserById,
  updateUserById,
} from "../controllers/userController";
import { requireAuth } from "../middlewares/requireAuth";
import { validateParams, validatePatch } from "../middlewares/validate";
import { userIdSchema, userUpdateSchema } from "../schemas/user";

const router = Router();

router.get("/users/:id", validateParams(userIdSchema, getUserById));
router.patch(
  "/users/:id",
  requireAuth,
  validatePatch(userIdSchema, userUpdateSchema, updateUserById),
);
router.delete(
  "/users/:id",
  requireAuth,
  validateParams(userIdSchema, deleteUserById),
);
export default router;
