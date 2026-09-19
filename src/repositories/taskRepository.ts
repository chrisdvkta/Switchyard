import { prisma } from "../lib/prisma";
import type {
  CommentUpdateInput,
  TaskCommentInput,
  TaskInput,
  TaskUpdateInput,
} from "../schemas/task";

type AttachmentMetadata = {
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
  storagePath: string;
  taskId: string;
  uploaderId: string;
};

export class TaskRepository {
  async create(projectId: string, createdById: string, data: TaskInput) {
    return prisma.task.create({
      data: {
        title: data.title,
        priority: data.priority,
        status: data.status,
        description: data.description,
        dueDate: data.dueDate,
        projectId,
        createdById,
        assigneeId: data.assigneeId,
      },
    });
  }

  async get(projectId: string) {
    return prisma.task.findMany({
      where: {
        projectId,
      },
    });
  }

  async getUnique(projectId: string, taskId: string) {
    return prisma.task.findFirst({
      where: {
        id: taskId,
        projectId,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            avatarUrl: true,
          },
        },
      },
    });
  }

  async delete(projectId: string, taskId: string) {
    return prisma.task.delete({
      where: {
        id: taskId,
        projectId,
      },
    });
  }

  async update(projectId: string, taskId: string, data: TaskUpdateInput) {
    return prisma.task.update({
      where: {
        id: taskId,
        projectId,
      },
      data,
    });
  }

  async findById(taskId: string) {
    return prisma.task.findUnique({
      where: { id: taskId },
      select: { projectId: true },
    });
  }

  async createComment(
    taskId: string,
    authorId: string,
    data: TaskCommentInput,
  ) {
    return prisma.comment.create({
      data: {
        taskId,
        content: data.content,
        authorId,
      },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
  }

  async getComments(taskId: string) {
    return prisma.comment.findMany({
      where: { taskId },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "asc" },
    });
  }

  async getComment(taskId: string, commentId: string) {
    return prisma.comment.findFirst({ where: { id: commentId, taskId } });
  }

  async updateComment(commentId: string, data: CommentUpdateInput) {
    return prisma.comment.update({ where: { id: commentId }, data });
  }

  async deleteComment(commentId: string) {
    return prisma.comment.delete({ where: { id: commentId } });
  }

  async createAttachment(metadata: AttachmentMetadata) {
    return prisma.attachment.create({
      data: metadata,
    });
  }
}
