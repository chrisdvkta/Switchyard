import { Router } from "express";
import {
  createTask,
  deleteTask,
  updateTask,
} from "../controllers/taskController";
import { requireAuth } from "../middlewares/requireAuth";
import { validatePatch } from "../middlewares/validate";
import { projectIdParamSchema } from "../schemas/project";
import { taskSchema } from "../schemas/task";

const router = Router({ mergeParams: true });

router.post(
  "/",
  requireAuth,
  validatePatch(projectIdParamSchema, taskSchema, createTask),
);

// router.get("/", getTasks);

router.delete("/", deleteTask);

router.patch("/", updateTask);

export default router;
