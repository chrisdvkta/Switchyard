import { Router } from "express";
import {
  deleteUserById,
  getUserById,
  searchUsers,
  updateUserById,
} from "../controllers/userController";
import { requireAuth } from "../middlewares/requireAuth";
import {
  validateParams,
  validatePatch,
  validateQuery,
} from "../middlewares/validate";
import {
  userIdSchema,
  userSearchSchema,
  userUpdateSchema,
} from "../schemas/user";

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
router.get("/search", validateQuery(userSearchSchema, searchUsers));
export default router;
