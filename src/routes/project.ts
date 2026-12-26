import { Router } from "express";
import { projectController } from "../controllers/projectController";
import { tagController } from "../controllers/tagController";
import { taskController } from "../controllers/taskController";
import { requireAuth } from "../middlewares/requireAuth";
import { validate } from "../middlewares/validate";
import {
  memberAddSchema,
  memberParamsSchema,
  memberUpdateSchema,
  projectCreateSchema,
  projectParamsSchema,
  projectUpdateSchema,
} from "../schemas/project";
import { tagCreateSchema, tagParamsSchema } from "../schemas/tag";
import {
  taskAssignSchema,
  taskCreateSchema,
  taskListQuerySchema,
  taskParamsSchema,
  taskStatusUpdateSchema,
  taskUpdateSchema,
} from "../schemas/task";
import { asyncHandler } from "../utils/asyncHandler";

const router = Router();
router.use(requireAuth);

router.post(
  "/",
  validate({ body: projectCreateSchema }, projectController.create),
);
router.get("/", asyncHandler(projectController.list));
router.get(
  "/:projectId",
  validate({ params: projectParamsSchema }, projectController.get),
);
router.patch(
  "/:projectId",
  validate(
    { params: projectParamsSchema, body: projectUpdateSchema },
    projectController.update,
  ),
);
router.delete(
  "/:projectId",
  validate({ params: projectParamsSchema }, projectController.delete),
);

// Members
router.post(
  "/:projectId/members",
  validate(
    { params: projectParamsSchema, body: memberAddSchema },
    projectController.addMember,
  ),
);
router.patch(
  "/:projectId/members/:userId",
  validate(
    { params: memberParamsSchema, body: memberUpdateSchema },
    projectController.updateMemberRole,
  ),
);
router.delete(
  "/:projectId/members/:userId",
  validate({ params: memberParamsSchema }, projectController.removeMember),
);

// Tags
router.post(
  "/:projectId/tags",
  validate(
    { params: projectParamsSchema, body: tagCreateSchema },
    tagController.create,
  ),
);
router.get(
  "/:projectId/tags",
  validate({ params: projectParamsSchema }, tagController.list),
);
router.delete(
  "/:projectId/tags/:tagId",
  validate({ params: tagParamsSchema }, tagController.delete),
);

// Tasks
router.post(
  "/:projectId/tasks",
  validate(
    { params: projectParamsSchema, body: taskCreateSchema },
    taskController.create,
  ),
);
router.get(
  "/:projectId/tasks",
  validate(
    { params: projectParamsSchema, query: taskListQuerySchema },
    taskController.list,
  ),
);
router.get(
  "/:projectId/tasks/:taskId",
  validate({ params: taskParamsSchema }, taskController.get),
);
router.patch(
  "/:projectId/tasks/:taskId",
  validate(
    { params: taskParamsSchema, body: taskUpdateSchema },
    taskController.update,
  ),
);
router.patch(
  "/:projectId/tasks/:taskId/assign",
  validate(
    { params: taskParamsSchema, body: taskAssignSchema },
    taskController.update,
  ),
);
router.patch(
  "/:projectId/tasks/:taskId/status",
  validate(
    { params: taskParamsSchema, body: taskStatusUpdateSchema },
    taskController.update,
  ),
);
router.delete(
  "/:projectId/tasks/:taskId",
  validate({ params: taskParamsSchema }, taskController.delete),
);

export default router;
