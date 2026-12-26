import { prisma } from "../lib/prisma";
import type { TagCreateInput } from "../schemas/tag";

export const tagRepository = {
  create(projectId: string, data: TagCreateInput) {
    return prisma.tag.create({ data: { ...data, projectId } });
  },

  findByProject(projectId: string) {
    return prisma.tag.findMany({
      where: { projectId },
      orderBy: { name: "asc" },
    });
  },

  findOne(projectId: string, tagId: string) {
    return prisma.tag.findFirst({ where: { id: tagId, projectId } });
  },

  findByName(projectId: string, name: string) {
    return prisma.tag.findUnique({
      where: { projectId_name: { projectId, name } },
    });
  },

  async delete(id: string) {
    await prisma.tag.delete({ where: { id } });
  },

  async attach(taskId: string, tagId: string) {
    await prisma.taskTag.upsert({
      where: { taskId_tagId: { taskId, tagId } },
      create: { taskId, tagId },
      update: {},
    });
  },

  async detach(taskId: string, tagId: string) {
    await prisma.taskTag.deleteMany({ where: { taskId, tagId } });
  },
};
