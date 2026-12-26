import type { Prisma } from "../../prisma/generated/client";
import { prisma } from "../lib/prisma";
import type {
  TaskCreateInput,
  TaskListQuery,
  TaskUpdateInput,
} from "../schemas/task";
import { taskFilters, taskOrder } from "./taskFilters";
import { publicUserSelect } from "./userRepository";

const taskInclude = {
  assignee: { select: publicUserSelect },
  createdBy: { select: publicUserSelect },
  taskTags: {
    select: { tag: true },
    orderBy: { tag: { name: "asc" } },
  },
  _count: { select: { comments: true, attachments: true } },
} satisfies Prisma.TaskInclude;

export type TaskWithRelations = Prisma.TaskGetPayload<{
  include: typeof taskInclude;
}>;

export const taskRepository = {
  create(projectId: string, createdById: string, data: TaskCreateInput) {
    return prisma.task.create({
      data: { ...data, projectId, createdById },
      include: taskInclude,
    });
  },

  /** Returns up to `limit + 1` tasks, so the caller can tell if more follow. */
  findMany(projectId: string, query: TaskListQuery) {
    return prisma.task.findMany({
      where: taskFilters(projectId, query),
      orderBy: taskOrder(query.sort, query.order),
      take: query.limit + 1,
      include: taskInclude,
    });
  },

  findOne(projectId: string, taskId: string) {
    return prisma.task.findFirst({
      where: { id: taskId, projectId },
      include: taskInclude,
    });
  },

  findProjectId(taskId: string) {
    return prisma.task.findUnique({
      where: { id: taskId },
      select: { projectId: true },
    });
  },

  update(projectId: string, taskId: string, data: TaskUpdateInput) {
    return prisma.task.update({
      where: { id: taskId, projectId },
      data,
      include: taskInclude,
    });
  },

  async delete(projectId: string, taskId: string) {
    await prisma.task.delete({ where: { id: taskId, projectId } });
  },
};
