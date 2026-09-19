import { Router } from "express";
import {
  attachToTask,
  createTask,
  deleteTask,
  getTasks,
  getUniqueTask,
  updateTask,
} from "../controllers/taskController";
import { upload } from "../lib/multer";
import { requireAuth } from "../middlewares/requireAuth";
import { validateParams, validatePatch } from "../middlewares/validate";
import { projectIdParamSchema } from "../schemas/project";
import {
  taskIdSchema,
  taskParamsSchema,
  taskSchema,
  taskUpdateSchema,
} from "../schemas/task";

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

router.patch(
  "/:taskId",
  requireAuth,
  validatePatch(taskParamsSchema, taskUpdateSchema, updateTask),
);

router.post(
  "/:taskId/attachments",
  requireAuth,
  upload.single("file"),
  validateParams(taskIdSchema, attachToTask),
);

export default router;
