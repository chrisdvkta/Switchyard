import { Router } from "express";
import {
  addTaskComment,
  deleteTaskComment,
  getTaskComments,
  updateTaskComment,
} from "../controllers/taskController";
import { requireAuth } from "../middlewares/requireAuth";
import { validateParams, validatePatch } from "../middlewares/validate";
import {
  commentParamsSchema,
  commentUpdateSchema,
  taskCommentSchema,
  taskIdSchema,
} from "../schemas/task";

const router = Router();

router.post("/:taskId/comments", requireAuth, validatePatch(taskIdSchema, taskCommentSchema, addTaskComment));
router.get("/:taskId/comments", requireAuth, validateParams(taskIdSchema, getTaskComments));
router.patch("/:taskId/comments/:commentId", requireAuth, validatePatch(commentParamsSchema, commentUpdateSchema, updateTaskComment));
router.delete("/:taskId/comments/:commentId", requireAuth, validateParams(commentParamsSchema, deleteTaskComment));

export default router;
