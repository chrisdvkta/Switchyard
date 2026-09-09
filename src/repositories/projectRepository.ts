import { prisma } from "../lib/prisma";
import type {
  ProjectMemberRoleInput,
  ProjectUpdateInput,
} from "../schemas/project";

export class ProjectRepository {
  async create(name: string, userId: string, description?: string) {
    return prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          name,
          description,
          ownerId: userId,
        },
      });

      await tx.projectMember.create({
        data: {
          projectId: project.id,
          userId,
          role: "OWNER",
        },
      });
      return project;
    });
  }

  async projects(userId: string) {
    return prisma.projectMember.findMany({
      where: {
        userId,
      },
      include: {
        project: true,
      },
    });
  }

  async getProjectForUser(userId: string, projectId: string) {
    return prisma.projectMember.findFirst({
      where: {
        userId,
        projectId,
      },
      include: {
        project: {
          include: {
            projectMembers: {
              include: {
                user: true,
              },
            },
          },
        },
      },
    });
  }

  async updateProject(id: string, data: ProjectUpdateInput) {
    return prisma.project.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined
          ? { description: data.description }
          : {}),
      },
    });
  }

  async delete(id: string) {
    //cleanups on tasks
    return prisma.project.delete({
      where: {
        id: id,
      },
    });
  }

  async findProjectMember(projectId: string, userId: string) {
    return prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId,
          projectId,
        },
      },
    });
  }

  async addMember(
    projectId: string,
    userId: string,
    role: "ADMIN" | "MEMBER" | "VIEWER",
  ) {
    return prisma.projectMember.create({
      data: {
        projectId,
        userId,
        role,
      },
    });
  }

  async findUserById(id: string) {
    return prisma.user.findUnique({
      where: {
        id,
      },
    });
  }

  async deleteProjectMember(projectId: string, userId: string) {
    return prisma.projectMember.delete({
      where: {
        userId_projectId: {
          userId,
          projectId,
        },
      },
    });
  }

  async updateProjectMemberRole(
    projectId: string,
    userId: string,
    role: ProjectMemberRoleInput,
  ) {
    return prisma.projectMember.update({
      where: {
        userId_projectId: {
          userId,
          projectId,
        },
      },
      data: {
        role,
      },
    });
  }
}
