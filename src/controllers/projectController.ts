import type { NextFunction, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import type { ProjectInput } from "../schemas/project";
import { projectService } from "../services/projectService";
import type { AuthRequest } from "../types/auth";

export async function createProject(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  body: ProjectInput,
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }
    const project = await projectService.create(body, req.user.id);
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
}
