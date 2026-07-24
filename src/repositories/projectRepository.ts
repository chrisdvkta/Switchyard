import { prisma } from "../lib/prisma";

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
}
