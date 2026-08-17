import { Router } from "express";
import {
  addProjectMembers,
  createProject,
  deleteProjectById,
  getProjectById,
  getProjects,
  updateProjectById,
} from "../controllers/projectController";
import { requireAuth } from "../middlewares/requireAuth";
import {
  validateBody,
  validateParams,
  validatePatch,
} from "../middlewares/validate";
import {
  addProjectMemberSchema,
  projectSchema,
  projectUpdateSchema,
} from "../schemas/project";
import { projectIdSchema } from "./../schemas/project";

const router = Router();

router.post("/", requireAuth, validateBody(projectSchema, createProject));
router.post(
  "/:id/members",
  requireAuth,
  validatePatch(projectIdSchema, addProjectMemberSchema, addProjectMembers),
);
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

export default router;
