import { Router } from "express";
import {
  createProject,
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
import { projectSchema, projectUpdateSchema } from "../schemas/project";
import { projectIdSchema } from "./../schemas/project";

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
export default router;
