import { NotFoundError, ValidationError } from "../errors";
import { removeStoredFiles } from "../lib/storage";
import { realtime } from "../realtime/publisher";
import { attachmentRepository } from "../repositories/attachmentRepository";
import { projectRepository } from "../repositories/projectRepository";
import {
  type TaskWithRelations,
  taskRepository,
} from "../repositories/taskRepository";
import type {
  TaskCreateInput,
  TaskListQuery,
  TaskUpdateInput,
} from "../schemas/task";
import { createTaskCursor } from "../utils/taskCursor";
import { accessService } from "./accessService";

/** Hides the join table and count objects from API clients. */
function toTask({ taskTags, _count, ...task }: TaskWithRelations) {
  return {
    ...task,
    tags: taskTags.map(({ tag }) => tag),
    commentCount: _count.comments,
    attachmentCount: _count.attachments,
  };
}

async function assertAssignable(projectId: string, assigneeId: string) {
  if (!(await projectRepository.findMember(projectId, assigneeId))) {
    throw new ValidationError("The assignee must be a member of the project");
  }
}

async function requireTaskInProject(projectId: string, taskId: string) {
  const task = await taskRepository.findOne(projectId, taskId);
  if (!task) {
    throw new NotFoundError("Task not found");
  }
  return task;
}

export const taskService = {
  async create(projectId: string, userId: string, data: TaskCreateInput) {
    await accessService.requireProject(projectId, userId, "task:write");
    if (data.assigneeId) {
      await assertAssignable(projectId, data.assigneeId);
    }

    const task = await taskRepository.create(projectId, userId, data);
    realtime.publish("task:created", { projectId, taskId: task.id });
    return toTask(task);
  },

  async list(projectId: string, userId: string, query: TaskListQuery) {
    await accessService.requireProject(projectId, userId);

    const found = await taskRepository.findMany(projectId, query);
    const page = found.slice(0, query.limit);
    const last = page.at(-1);
    const hasMore = found.length > page.length;

    return {
      tasks: page.map(toTask),
      nextCursor: hasMore && last ? createTaskCursor(last, query.sort) : null,
    };
  },

  async get(projectId: string, taskId: string, userId: string) {
    await accessService.requireProject(projectId, userId);
    return toTask(await requireTaskInProject(projectId, taskId));
  },

  async update(
    projectId: string,
    taskId: string,
    userId: string,
    data: TaskUpdateInput,
  ) {
    await accessService.requireProject(projectId, userId, "task:write");
    const previous = await requireTaskInProject(projectId, taskId);
    if (data.assigneeId) {
      await assertAssignable(projectId, data.assigneeId);
    }

    const task = await taskRepository.update(projectId, taskId, data);
    realtime.publish("task:updated", { projectId, taskId });
    if (task.assigneeId !== previous.assigneeId) {
      realtime.publish("task:assigned", {
        projectId,
        taskId,
        assigneeId: task.assigneeId,
      });
    }
    return toTask(task);
  },

  async delete(projectId: string, taskId: string, userId: string) {
    await accessService.requireProject(projectId, userId, "task:delete");
    await requireTaskInProject(projectId, taskId);

    const files = await attachmentRepository.findPathsByTask(taskId);
    await taskRepository.delete(projectId, taskId);
    realtime.publish("task:deleted", { projectId, taskId });
    await removeStoredFiles(files);
  },
};
