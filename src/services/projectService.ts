import type { Status } from "../../prisma/generated/enums";
import { ConflictError, ForbiddenError, NotFoundError } from "../errors";
import { removeStoredFiles } from "../lib/storage";
import { can, rolePermissions } from "../policies/projectPolicy";
import { realtime } from "../realtime/publisher";
import { attachmentRepository } from "../repositories/attachmentRepository";
import { projectRepository } from "../repositories/projectRepository";
import { userRepository } from "../repositories/userRepository";
import type {
  AssignableRole,
  MemberAddInput,
  ProjectCreateInput,
  ProjectUpdateInput,
} from "../schemas/project";
import { accessService } from "./accessService";

type TaskCounts = Record<Status, number>;

const noTasks: TaskCounts = { TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 };

async function countTasks(projectIds: string[]) {
  const countsByProject = new Map<string, TaskCounts>();
  for (const row of await projectRepository.countTasksByStatus(projectIds)) {
    const counts = countsByProject.get(row.projectId) ?? { ...noTasks };
    counts[row.status] = row._count;
    countsByProject.set(row.projectId, counts);
  }
  return countsByProject;
}

async function requireMember(projectId: string, userId: string) {
  const member = await projectRepository.findMember(projectId, userId);
  if (!member) {
    throw new NotFoundError("This person is not a member of the project");
  }
  return member;
}

export const projectService = {
  create(userId: string, data: ProjectCreateInput) {
    return projectRepository.create(userId, data);
  },

  async list(userId: string) {
    const memberships = await projectRepository.findMembershipsOfUser(userId);
    const taskCounts = await countTasks(
      memberships.map(({ project }) => project.id),
    );

    return memberships.map(({ role, project: { _count, ...project } }) => ({
      ...project,
      role,
      memberCount: _count.projectMembers,
      taskCounts: taskCounts.get(project.id) ?? noTasks,
    }));
  },

  async get(projectId: string, userId: string) {
    const { role } = await accessService.requireProject(projectId, userId);
    const found = await projectRepository.findWithMembers(projectId);
    if (!found) {
      throw new NotFoundError("Project not found");
    }
    const { projectMembers, ...project } = found;
    return {
      ...project,
      role,
      permissions: rolePermissions[role],
      members: projectMembers,
    };
  },

  async update(projectId: string, userId: string, data: ProjectUpdateInput) {
    await accessService.requireProject(projectId, userId, "project:update");
    const project = await projectRepository.update(projectId, data);
    realtime.publish("project:updated", { projectId });
    return project;
  },

  async delete(projectId: string, userId: string) {
    await accessService.requireProject(projectId, userId, "project:delete");
    const files = await attachmentRepository.findPathsByProject(projectId);
    await projectRepository.delete(projectId);
    realtime.publish("project:deleted", { projectId });
    await removeStoredFiles(files);
  },

  async addMember(projectId: string, userId: string, data: MemberAddInput) {
    const { role } = await accessService.requireProject(
      projectId,
      userId,
      "member:manage",
    );
    if (data.role === "ADMIN" && !can(role, "member:manage-admins")) {
      throw new ForbiddenError("Only the owner can add an admin");
    }
    if (!(await userRepository.findProfile(data.userId))) {
      throw new NotFoundError("User not found");
    }
    if (await projectRepository.findMember(projectId, data.userId)) {
      throw new ConflictError("This person is already a member");
    }

    const member = await projectRepository.addMember(
      projectId,
      data.userId,
      data.role,
    );
    realtime.publish("member:added", { projectId, userId: data.userId });
    return member;
  },

  async updateMemberRole(
    projectId: string,
    userId: string,
    memberId: string,
    newRole: AssignableRole,
  ) {
    await accessService.requireProject(
      projectId,
      userId,
      "member:manage-admins",
    );
    const member = await requireMember(projectId, memberId);
    if (member.role === "OWNER") {
      throw new ForbiddenError("The owner's role cannot be changed");
    }

    const updated = await projectRepository.updateMemberRole(
      projectId,
      memberId,
      newRole,
    );
    realtime.publish("member:updated", { projectId, userId: memberId });
    return updated;
  },

  /** Managers remove others; anyone except the owner can leave. */
  async removeMember(projectId: string, userId: string, memberId: string) {
    const isLeaving = userId === memberId;
    const { role } = await accessService.requireProject(
      projectId,
      userId,
      isLeaving ? undefined : "member:manage",
    );
    const member = await requireMember(projectId, memberId);
    if (member.role === "OWNER") {
      throw new ForbiddenError("The owner cannot be removed");
    }
    if (
      member.role === "ADMIN" &&
      !isLeaving &&
      !can(role, "member:manage-admins")
    ) {
      throw new ForbiddenError("Only the owner can remove an admin");
    }

    await projectRepository.removeMember(projectId, memberId);
    realtime.removeFromProject(projectId, memberId);
    realtime.publish("member:removed", { projectId, userId: memberId });
  },
};
