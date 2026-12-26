import { ForbiddenError, NotFoundError } from "../errors";
import { can } from "../policies/projectPolicy";
import { realtime } from "../realtime/publisher";
import { commentRepository } from "../repositories/commentRepository";
import type { CommentInput } from "../schemas/comment";
import { accessService } from "./accessService";

async function requireComment(taskId: string, commentId: string) {
  const comment = await commentRepository.findOne(taskId, commentId);
  if (!comment) {
    throw new NotFoundError("Comment not found");
  }
  return comment;
}

export const commentService = {
  async create(taskId: string, userId: string, data: CommentInput) {
    const { projectId } = await accessService.requireTask(
      taskId,
      userId,
      "comment:write",
    );
    const comment = await commentRepository.create(taskId, userId, data);
    realtime.publish("comment:added", {
      projectId,
      taskId,
      commentId: comment.id,
    });
    return comment;
  },

  async list(taskId: string, userId: string) {
    await accessService.requireTask(taskId, userId);
    return commentRepository.findByTask(taskId);
  },

  async update(
    taskId: string,
    commentId: string,
    userId: string,
    data: CommentInput,
  ) {
    const { projectId } = await accessService.requireTask(
      taskId,
      userId,
      "comment:write",
    );
    const comment = await requireComment(taskId, commentId);
    if (comment.authorId !== userId) {
      throw new ForbiddenError("Only the author can edit this comment");
    }

    const updated = await commentRepository.update(commentId, data);
    realtime.publish("comment:updated", { projectId, taskId, commentId });
    return updated;
  },

  async delete(taskId: string, commentId: string, userId: string) {
    const { projectId, role } = await accessService.requireTask(
      taskId,
      userId,
      "comment:write",
    );
    const comment = await requireComment(taskId, commentId);
    if (comment.authorId !== userId && !can(role, "comment:moderate")) {
      throw new ForbiddenError(
        "Only the author, an admin or the owner can delete this comment",
      );
    }

    await commentRepository.delete(commentId);
    realtime.publish("comment:deleted", { projectId, taskId, commentId });
  },
};
