import { ConflictError } from "../errors/ConflictError";
import { NotFoundError } from "../errors/NotFoundError";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import { ProjectRepository } from "../repositories/projectRepository";
import type {
  AddProjectMemberInput,
  ProjectInput,
  ProjectMemberRoleInput,
  ProjectUpdateInput,
} from "../schemas/project";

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

  async addProjectMembers(
    projectId: string,
    ownerId: string,
    data: AddProjectMemberInput,
  ) {
    const membership = await repository.getProjectForUser(ownerId, projectId);
    if (!membership) {
      throw new NotFoundError("Project not found");
    }
    if (membership?.project.ownerId !== ownerId) {
      throw new UnauthorizedError(
        "Only the owner can add or remove members from project",
      );
    }
    const targetUser = await repository.findUserById(data.userId);
    if (!targetUser) {
      throw new NotFoundError("Target user not found");
    }

    const existingMember = await repository.findProjectMember(
      projectId,
      data.userId,
    );
    if (existingMember) {
      throw new ConflictError("User is already a member");
    }

    return repository.addMember(projectId, data.userId, data.role);
  },

  async deleteProjectMember(
    projectId: string,
    userId: string,
    ownerId: string,
  ) {
    const membership = await repository.getProjectForUser(ownerId, projectId);
    if (!membership) {
      throw new NotFoundError("Project not found");
    }
    if (membership?.project.ownerId !== ownerId) {
      throw new UnauthorizedError(
        "Only the owner can add or remove members from project",
      );
    }
    const targetUser = await repository.findProjectMember(projectId, userId);
    if (!targetUser) {
      throw new NotFoundError("Target user not found");
    } else if (targetUser.role === "OWNER") {
      throw new UnauthorizedError("Cannot remove owner");
    }

    await repository.deleteProjectMember(projectId, userId);
  },

  async updateMemberRole(
    projectId: string,
    memberId: string,
    ownerId: string,
    role: ProjectMemberRoleInput,
  ) {
    const membership = await repository.getProjectForUser(ownerId, projectId);

    if (!membership) {
      throw new NotFoundError("Project not found");
    }

    if (membership?.project.ownerId !== ownerId) {
      throw new UnauthorizedError("Only owner can change member roles");
    }

    const targetUser = await repository.findProjectMember(projectId, memberId);

    if (!targetUser) {
      throw new NotFoundError("Target user not found");
    }

    if (targetUser.role === "OWNER") {
      throw new UnauthorizedError("Cannot change the owner's role");
    }

    return repository.updateProjectMemberRole(projectId, memberId, role);
  },
};
