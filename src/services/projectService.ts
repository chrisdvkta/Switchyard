import { NotFoundError } from "../errors/NotFoundError";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import { ProjectRepository } from "../repositories/projectRepository";
import type { ProjectInput, ProjectUpdateInput } from "../schemas/project";

const repository = new ProjectRepository();

export const projectService = {
  async create(input: ProjectInput, userId: string) {
    return repository.create(input.name, userId, input.description);
  },

  async getProjects(userId: string) {
    const memberships = await repository.projects(userId);

    return memberships.map((membership) => ({
      id: membership.project.id,
      name: membership.project.name,
      description: membership.project.description,
      createdAt: membership.project.createdAt,
      ownerId: membership.project.ownerId,
      role: membership.role,
    }));
  },

  async getProjectById(userId: string, projectId: string) {
    const membership = await repository.getProjectForUser(userId, projectId);

    if (!membership) {
      throw new NotFoundError("Does not exist");
    }

    return {
      id: membership.project.id,
      name: membership.project.name,
      description: membership.project.description,
      createdAt: membership.project.createdAt,
      ownerId: membership.project.ownerId,
      role: membership.role,
      members: membership.project.projectMembers.map((member) => ({
        id: member.id,
        userId: member.userId,
        role: member.role,
        user: {
          id: member.user.id,
          email: member.user.email,
          name: member.user.name,
          avatarUrl: member.user.avatarUrl,
        },
      })),
    };
  },

  async updateProjectById(
    userId: string,
    id: string,
    data: ProjectUpdateInput,
  ) {
    const membership = await repository.getProjectForUser(userId, id);

    if (!membership) {
      throw new NotFoundError("Project not found");
    }

    if (membership.project.ownerId !== userId) {
      throw new UnauthorizedError("Only the owner can update this project");
    }

    return repository.updateProject(id, data);
  },

  async deleteProjectById(userId: string, projectId: string) {
    const membership = await repository.getProjectForUser(userId, projectId);

    if (!membership) {
      throw new NotFoundError("Project not found");
    }

    if (membership.project.ownerId !== userId) {
      throw new UnauthorizedError("Only the owner can delete this project");
    }
    await repository.delete(projectId);
  },

  async addProjectMembers(projectId: string) {},
};
