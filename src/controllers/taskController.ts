import type { NextFunction, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import type { TaskInput } from "../schemas/task";
import { taskService } from "../services/taskService";
import type { AuthRequest } from "../types/auth";

export async function getTasks(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { projectId: string },
) {
  try {
    if (!req.user?.id) {
      throw new UnauthorizedError("User context is required");
    }

    const tasks = await taskService.getTasks(params.projectId, req.user?.id);
    res.status(200).json({ tasks });
  } catch (err) {
    next(err);
  }
}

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

export async function getUniqueTask(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { projectId: string; taskId: string },
) {
  try {
    if (!req.user?.id) {
      throw new UnauthorizedError("User context is required");
    }

    const task = await taskService.getUnique(
      params.projectId,
      params.taskId,
      req.user.id,
    );
    res.status(200).json({ task });
  } catch (err) {
    next(err);
  }
}

export async function deleteTask(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { projectId: string; taskId: string },
) {
  try {
    if (!req.user?.id) {
      throw new UnauthorizedError("User context is required");
    }

    await taskService.delete(params.projectId, params.taskId, req.user.id);
    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
}

export async function updateTask() {}

export async function assignTask() {}
