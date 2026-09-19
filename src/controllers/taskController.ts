import type { NextFunction, Response } from "express";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import { ValidationError } from "../errors/ValidationError";
import type {
  CommentUpdateInput,
  TaskCommentInput,
  TaskInput,
  TaskUpdateInput,
} from "../schemas/task";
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

export async function updateTask(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { projectId: string; taskId: string },
  body: TaskUpdateInput,
) {
  try {
    if (!req.user?.id) {
      throw new UnauthorizedError("Auth context is required");
    }
    const updatedTask = await taskService.update(
      params.projectId,
      params.taskId,
      req.user.id,
      body,
    );
    res.status(201).json(updatedTask);
  } catch (err) {
    next(err);
  }
}

export async function attachToTask(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { taskId: string },
) {
  try {
    if (!req.user?.id) {
      throw new UnauthorizedError("User context not found");
    }

    if (!req.file) {
      throw new ValidationError("File is required");
    }
    const file = req.file;
    const attachmentUrl = await taskService.attachToTask(
      params.taskId,
      req.user.id,
      file,
    );
    res.status(201).json({ attachment: attachmentUrl });
  } catch (err) {
    next(err);
  }
}

export async function addTaskComment(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { taskId: string },
  body: TaskCommentInput,
) {
  try {
    if (!req.user?.id) {
      throw new UnauthorizedError("User context not found");
    }
    const comment = await taskService.createComment(
      params.taskId,
      req.user.id,
      body,
    );

    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
}

export async function getTaskComments(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { taskId: string },
) {
  try {
    if (!req.user?.id) throw new UnauthorizedError("User context not found");
    const comments = await taskService.getComments(params.taskId, req.user.id);
    res.status(200).json({ comments });
  } catch (err) {
    next(err);
  }
}

export async function updateTaskComment(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { taskId: string; commentId: string },
  body: CommentUpdateInput,
) {
  try {
    if (!req.user?.id) throw new UnauthorizedError("User context not found");
    const comment = await taskService.updateComment(
      params.taskId,
      params.commentId,
      req.user.id,
      body,
    );
    res.status(200).json({ comment });
  } catch (err) {
    next(err);
  }
}

export async function deleteTaskComment(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
  params: { taskId: string; commentId: string },
) {
  try {
    if (!req.user?.id) throw new UnauthorizedError("User context not found");
    await taskService.deleteComment(
      params.taskId,
      params.commentId,
      req.user.id,
    );
    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
}
