import type { NextFunction, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import type { ProjectInput } from "../schemas/project";
import type { AuthRequest } from "../types/auth";
import { projectService } from "./../services/projectService";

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

export async function getProjects(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      throw new UnauthorizedError("Missing auth context");
    }
    const projects = await projectService.getProjects(req.user.id);
    return res.status(200).json({ projects });
  } catch (err) {
    next(err);
  }
}
