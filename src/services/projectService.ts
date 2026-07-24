import { ProjectRepository } from "../repositories/projectRepository";
import type { ProjectInput } from "../schemas/project";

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
};
