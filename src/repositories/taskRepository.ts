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
}
