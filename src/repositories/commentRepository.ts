import { prisma } from "../lib/prisma";
import type { CommentInput } from "../schemas/comment";
import { publicUserSelect } from "./userRepository";

const include = { author: { select: publicUserSelect } };

export const commentRepository = {
  create(taskId: string, authorId: string, data: CommentInput) {
    return prisma.comment.create({
      data: { ...data, taskId, authorId },
      include,
    });
  },

  findByTask(taskId: string) {
    return prisma.comment.findMany({
      where: { taskId },
      include,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
  },

  findOne(taskId: string, commentId: string) {
    return prisma.comment.findFirst({ where: { id: commentId, taskId } });
  },

  update(id: string, data: CommentInput) {
    return prisma.comment.update({ where: { id }, data, include });
  },

  async delete(id: string) {
    await prisma.comment.delete({ where: { id } });
  },
};
