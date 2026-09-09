import { Router } from "express";
import {
  addProjectMembers,
  createProject,
  deleteProjectById,
  deleteProjectMember,
  getProjectById,
  getProjects,
  updateProjectById,
  updateProjectMemberRole,
} from "../controllers/projectController";
import { requireAuth } from "../middlewares/requireAuth";
import {
  validateBody,
  validateParams,
  validatePatch,
} from "../middlewares/validate";
import {
  addProjectMemberSchema,
  deleteProjectMemberSchema,
  projectSchema,
  projectUpdateSchema,
  updateProjectMemberRoleSchema,
} from "../schemas/project";
import { projectIdSchema } from "./../schemas/project";
import taskRouter from "./task";
const router = Router();

router.post("/", requireAuth, validateBody(projectSchema, createProject));
router.get("/", requireAuth, getProjects);
router.get(
  "/:id",
  requireAuth,
  validateParams(projectIdSchema, getProjectById),
);

router.patch(
  "/:id",
  requireAuth,
  validatePatch(projectIdSchema, projectUpdateSchema, updateProjectById),
);

router.delete(
  "/:id",
  requireAuth,
  validateParams(projectIdSchema, deleteProjectById),
);

router.post(
  "/:id/members",
  requireAuth,
  validatePatch(projectIdSchema, addProjectMemberSchema, addProjectMembers),
);

router.delete(
  "/:id/members/:userId",
  requireAuth,
  validateParams(deleteProjectMemberSchema, deleteProjectMember),
);

router.patch(
  "/:id/members/:userId",
  requireAuth,
  validatePatch(
    deleteProjectMemberSchema,
    updateProjectMemberRoleSchema,
    updateProjectMemberRole,
  ),
);
router.use("/:projectId/tasks", taskRouter);
export default router;
