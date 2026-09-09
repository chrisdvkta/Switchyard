import { Router } from "express";
import {
  createTask,
  deleteTask,
  getTasks,
  getUniqueTask,
  updateTask,
} from "../controllers/taskController";
import { requireAuth } from "../middlewares/requireAuth";
import { validateParams, validatePatch } from "../middlewares/validate";
import { projectIdParamSchema } from "../schemas/project";
import { taskParamsSchema, taskSchema } from "../schemas/task";

const router = Router({ mergeParams: true });

router.post(
  "/",
  requireAuth,
  validatePatch(projectIdParamSchema, taskSchema, createTask),
);

router.get("/", requireAuth, validateParams(projectIdParamSchema, getTasks));
router.get(
  "/:taskId",
  requireAuth,
  validateParams(taskParamsSchema, getUniqueTask),
);
router.delete(
  "/:taskId",
  requireAuth,
  validateParams(taskParamsSchema, deleteTask),
);

router.patch("/", updateTask);

export default router;
