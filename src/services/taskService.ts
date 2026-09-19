import { NotFoundError } from "../errors/NotFoundError";
import { UnauthorizedError } from "../errors/UnauthorizedError";
import { TaskRepository } from "../repositories/taskRepository";
import type {
  CommentUpdateInput,
  TaskCommentInput,
  TaskInput,
  TaskUpdateInput,
} from "../schemas/task";
import { ProjectRepository } from "./../repositories/projectRepository";
const repository = new TaskRepository();
const projectRepository = new ProjectRepository();

async function getCommentContext(taskId: string, userId: string) {
  const task = await repository.findById(taskId);
  if (!task) {
    throw new NotFoundError("Task not found");
  }

  const membership = await projectRepository.findProjectMember(
    task.projectId,
    userId,
  );
  if (!membership) {
    throw new UnauthorizedError("User not part of the project");
  }

  return { membership };
}

export const taskService = {
  async createTask(projectId: string, userId: string, data: TaskInput) {
    const callerMembership = await projectRepository.findProjectMember(
      projectId,
      userId,
    );
    if (!callerMembership) {
      throw new UnauthorizedError(
        "Only project members can conduct this operation",
      );
    }

    if (data.assigneeId) {
      const assigneMembership = await projectRepository.findProjectMember(
        projectId,
        data.assigneeId,
      );

      if (!assigneMembership) {
        throw new UnauthorizedError("Not a member of project.");
      }
    }
    return await repository.create(projectId, userId, data);
  },

  async getTasks(projectId: string, memberId: string) {
    const membership = await projectRepository.findProjectMember(
      projectId,
      memberId,
    );

    if (!membership) {
      throw new UnauthorizedError("User not part of project");
    }

    const tasks = await repository.get(projectId);

    return tasks;
  },

  async getUnique(projectId: string, taskId: string, memberId: string) {
    const membership = await projectRepository.findProjectMember(
      projectId,
      memberId,
    );

    if (!membership) {
      throw new UnauthorizedError("User not part of project");
    }

    const task = await repository.getUnique(projectId, taskId);

    if (!task) {
      throw new NotFoundError("Task not found");
    }

    return task;
  },

  async delete(projectId: string, taskId: string, memberId: string) {
    const membership = await projectRepository.findProjectMember(
      projectId,
      memberId,
    );

    if (!membership) {
      throw new UnauthorizedError("User not part of project");
    }

    if (membership.role !== "OWNER" && membership.role !== "ADMIN") {
      throw new UnauthorizedError("Only owners and admins can delete tasks");
    }

    const task = await repository.getUnique(projectId, taskId);
    if (!task) {
      throw new NotFoundError("Task not found");
    }

    return await repository.delete(projectId, taskId);
  },

  async update(
    projectId: string,
    taskId: string,
    ownerId: string,
    data: TaskUpdateInput,
  ) {
    const projectMembership = await projectRepository.findProjectMember(
      projectId,
      ownerId,
    );

    if (!projectMembership) {
      throw new UnauthorizedError("User not part of project");
    }

    if (
      projectMembership.role !== "OWNER" &&
      projectMembership.role !== "ADMIN"
    ) {
      throw new UnauthorizedError("Only owners and admins can delete tasks");
    }

    const task = await repository.getUnique(projectId, taskId);
    if (!task) {
      throw new NotFoundError("Task not found.");
    }

    return repository.update(projectId, taskId, data);
  },

  async createComment(
    taskId: string,
    userId: string,
    data: TaskCommentInput,
  ) {
    await getCommentContext(taskId, userId);
    return repository.createComment(taskId, userId, data);
  },

  async getComments(taskId: string, userId: string) {
    await getCommentContext(taskId, userId);
    return repository.getComments(taskId);
  },

  async updateComment(
    taskId: string,
    commentId: string,
    userId: string,
    data: CommentUpdateInput,
  ) {
    await getCommentContext(taskId, userId);
    const comment = await repository.getComment(taskId, commentId);
    if (!comment) {
      throw new NotFoundError("Comment not found");
    }
    if (comment.authorId !== userId) {
      throw new UnauthorizedError("Only the author can update this comment");
    }
    return repository.updateComment(commentId, data);
  },

  async deleteComment(taskId: string, commentId: string, userId: string) {
    const { membership } = await getCommentContext(taskId, userId);
    const comment = await repository.getComment(taskId, commentId);
    if (!comment) {
      throw new NotFoundError("Comment not found");
    }
    if (
      comment.authorId !== userId &&
      membership.role !== "OWNER" &&
      membership.role !== "ADMIN"
    ) {
      throw new UnauthorizedError("Not allowed to delete this comment");
    }
    await repository.deleteComment(commentId);
  },
};
