import { Router } from "express";
import { createProject, getProjects } from "../controllers/projectController";
import { requireAuth } from "../middlewares/requireAuth";
import { validateBody } from "../middlewares/validate";
import { projectSchema } from "../schemas/project";

const router = Router();

router.post("/", requireAuth, validateBody(projectSchema, createProject));
router.get("/", requireAuth, getProjects);

export default router;
