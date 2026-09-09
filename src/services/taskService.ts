import { UnauthorizedError } from "../errors/UnauthorizedError";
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
};
