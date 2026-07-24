import { ProjectRepository } from "../repositories/projectRepository";
import type { ProjectInput } from "../schemas/project";

const repository = new ProjectRepository();

export const projectService = {
  async create(input: ProjectInput, userId: string) {
    return repository.create(input.name, userId, input.description);
  },
};
