import { UnauthorizedError } from "../errors/UnauthorizedError";
import { NotFoundError } from "../errors/NotFoundError";
import { TaskRepository } from "../repositories/taskRepository";
import type { TaskInput } from "../schemas/task";
import { ProjectRepository } from "./../repositories/projectRepository";
const repository = new TaskRepository();
const projectRepository = new ProjectRepository();
export const taskService = {
  async createTask(projectId: string, userId: string, data: TaskInput) {
    const callerMembership = await projectRepository.findProjectMember(
      projectId,
      userId,
    );
    if (!callerMembership) {
      throw new UnauthorizedError(
        "Only project members can conduct this operation",
      );
    }

    if (data.assigneeId) {
      const assigneMembership = await projectRepository.findProjectMember(
        projectId,
        data.assigneeId,
      );

      if (!assigneMembership) {
        throw new UnauthorizedError("Not a member of project.");
      }
    }
    return await repository.create(projectId, userId, data);
  },

  async getTasks(projectId: string, memberId: string) {
    const membership = await projectRepository.findProjectMember(
      projectId,
      memberId,
    );

    if (!membership) {
      throw new UnauthorizedError("User not part of project");
    }

    const tasks = await repository.get(projectId);

    return tasks;
  },

  async getUnique(projectId: string, taskId: string, memberId: string) {
    const membership = await projectRepository.findProjectMember(
      projectId,
      memberId,
    );

    if (!membership) {
      throw new UnauthorizedError("User not part of project");
    }

    const task = await repository.getUnique(projectId, taskId);

    if (!task) {
      throw new NotFoundError("Task not found");
    }

    return task;
  },

  async delete(projectId: string, taskId: string, memberId: string) {
    const membership = await projectRepository.findProjectMember(
      projectId,
      memberId,
    );

    if (!membership) {
      throw new UnauthorizedError("User not part of project");
    }

    if (membership.role !== "OWNER" && membership.role !== "ADMIN") {
      throw new UnauthorizedError("Only owners and admins can delete tasks");
    }

    const task = await repository.getUnique(projectId, taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    return await repository.delete(projectId, taskId);
  },
};
