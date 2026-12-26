import type { Role } from "../../prisma/generated/enums";
import { ForbiddenError, NotFoundError } from "../errors";
import { can, type Permission } from "../policies/projectPolicy";
import { projectRepository } from "../repositories/projectRepository";
import { taskRepository } from "../repositories/taskRepository";

/**
 * Authorization for everything that lives inside a project.
 *
 * Outsiders get 404 so that they cannot learn which projects or tasks exist.
 * Members without the needed permission get 403.
 */
export const accessService = {
  async requireProject(
    projectId: string,
    userId: string,
    permission?: Permission,
  ): Promise<{ role: Role }> {
    const membership = await projectRepository.findMember(projectId, userId);
    if (!membership) {
      throw new NotFoundError("Project not found");
    }
    assertPermission(membership.role, permission);
    return { role: membership.role };
  },

  async requireTask(
    taskId: string,
    userId: string,
    permission?: Permission,
  ): Promise<{ role: Role; projectId: string }> {
    const task = await taskRepository.findProjectId(taskId);
    const membership =
      task && (await projectRepository.findMember(task.projectId, userId));
    if (!membership) {
      throw new NotFoundError("Task not found");
    }
    assertPermission(membership.role, permission);
    return { role: membership.role, projectId: task.projectId };
  },
};

function assertPermission(role: Role, permission?: Permission) {
  if (permission && !can(role, permission)) {
    throw new ForbiddenError("Your role in this project does not allow this");
  }
}
