import { prisma } from "../lib/prisma";
import type { TaskInput } from "../schemas/task";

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
}
