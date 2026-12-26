import type { Request, Response } from "express";
import { currentUser } from "../middlewares/requireAuth";
import type { CommentInput, CommentParams } from "../schemas/comment";
import type { TaskIdParams } from "../schemas/task";
import { commentService } from "../services/commentService";

export const commentController = {
  async create(
    { params, body }: { params: TaskIdParams; body: CommentInput },
    req: Request,
    res: Response,
  ) {
    const comment = await commentService.create(
      params.taskId,
      currentUser(req).id,
      body,
    );
    res.status(201).json({ comment });
  },

  async list(
    { params }: { params: TaskIdParams },
    req: Request,
    res: Response,
  ) {
    const comments = await commentService.list(
      params.taskId,
      currentUser(req).id,
    );
    res.status(200).json({ comments });
  },

  async update(
    { params, body }: { params: CommentParams; body: CommentInput },
    req: Request,
    res: Response,
  ) {
    const comment = await commentService.update(
      params.taskId,
      params.commentId,
      currentUser(req).id,
      body,
    );
    res.status(200).json({ comment });
  },

  async delete(
    { params }: { params: CommentParams },
    req: Request,
    res: Response,
  ) {
    await commentService.delete(
      params.taskId,
      params.commentId,
      currentUser(req).id,
    );
    res.sendStatus(204);
  },
};
