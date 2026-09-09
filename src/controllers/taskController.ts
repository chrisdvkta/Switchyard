import type { NextFunction, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import type { TaskInput } from "../schemas/task";
import { taskService } from "../services/taskService";
import type { AuthRequest } from "../types/auth";

export async function getTasks(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  body: TaskInput,
  params: { projectId: string },
) {}

export async function createTask(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { projectId: string },
  body: TaskInput,
) {
  try {
    const projectId = params.projectId;
    if (!req.user?.id) {
      throw new UnauthorizedError("User context is required");
    }

    const task = await taskService.createTask(projectId, req.user.id, body);
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function deleteTask() {}

export async function updateTask() {}

export async function assignTask() {}
