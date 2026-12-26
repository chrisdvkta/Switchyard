import type { Prisma } from "../../prisma/generated/client";
import { prisma } from "../lib/prisma";
import type {
  AssignableRole,
  ProjectCreateInput,
  ProjectUpdateInput,
} from "../schemas/project";
import { publicUserSelect } from "./userRepository";

/** Members of the same project may see each other's email address. */
const memberSelect = {
  userId: true,
  role: true,
  user: { select: { ...publicUserSelect, email: true } },
} satisfies Prisma.ProjectMemberSelect;

export const projectRepository = {
  create(ownerId: string, data: ProjectCreateInput) {
    return prisma.project.create({
      data: {
        ...data,
        ownerId,
        projectMembers: { create: { userId: ownerId, role: "OWNER" } },
      },
    });
  },

  findMembershipsOfUser(userId: string) {
    return prisma.projectMember.findMany({
      where: { userId },
      select: {
        role: true,
        project: { include: { _count: { select: { projectMembers: true } } } },
      },
      orderBy: { project: { createdAt: "desc" } },
    });
  },

  countTasksByStatus(projectIds: string[]) {
    return prisma.task.groupBy({
      by: ["projectId", "status"],
      where: { projectId: { in: projectIds } },
      _count: true,
    });
  },

  findWithMembers(projectId: string) {
    return prisma.project.findUnique({
      where: { id: projectId },
      include: {
        projectMembers: {
          select: memberSelect,
          orderBy: [{ role: "asc" }, { user: { name: "asc" } }],
        },
      },
    });
  },

  findOwnedAndShared(ownerId: string) {
    return prisma.project.findMany({
      where: {
        ownerId,
        projectMembers: { some: { userId: { not: ownerId } } },
      },
      select: { id: true, name: true },
    });
  },

  update(id: string, data: ProjectUpdateInput) {
    return prisma.project.update({ where: { id }, data });
  },

  async delete(id: string) {
    await prisma.project.delete({ where: { id } });
  },

  findMember(projectId: string, userId: string) {
    return prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
  },

  addMember(projectId: string, userId: string, role: AssignableRole) {
    return prisma.projectMember.create({
      data: { projectId, userId, role },
      select: memberSelect,
    });
  },

  updateMemberRole(projectId: string, userId: string, role: AssignableRole) {
    return prisma.projectMember.update({
      where: { projectId_userId: { projectId, userId } },
      data: { role },
      select: memberSelect,
    });
  },

  /** An assignee must be a member, so the person's tasks become unassigned. */
  async removeMember(projectId: string, userId: string) {
    await prisma.$transaction([
      prisma.task.updateMany({
        where: { projectId, assigneeId: userId },
        data: { assigneeId: null },
      }),
      prisma.projectMember.delete({
        where: { projectId_userId: { projectId, userId } },
      }),
    ]);
  },
};
