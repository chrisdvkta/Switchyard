import { ConflictError, NotFoundError } from "../errors";
import { realtime } from "../realtime/publisher";
import { tagRepository } from "../repositories/tagRepository";
import type { TagCreateInput } from "../schemas/tag";
import { accessService } from "./accessService";

async function assertTagInProject(projectId: string, tagId: string) {
  if (!(await tagRepository.findOne(projectId, tagId))) {
    throw new NotFoundError("Tag not found");
  }
}

export const tagService = {
  async create(projectId: string, userId: string, data: TagCreateInput) {
    await accessService.requireProject(projectId, userId, "tag:write");
    if (await tagRepository.findByName(projectId, data.name)) {
      throw new ConflictError("This project already has a tag with that name");
    }
    const tag = await tagRepository.create(projectId, data);
    realtime.publish("tag:created", { projectId, tagId: tag.id });
    return tag;
  },

  async list(projectId: string, userId: string) {
    await accessService.requireProject(projectId, userId);
    return tagRepository.findByProject(projectId);
  },

  async delete(projectId: string, tagId: string, userId: string) {
    await accessService.requireProject(projectId, userId, "tag:delete");
    await assertTagInProject(projectId, tagId);
    await tagRepository.delete(tagId);
    realtime.publish("tag:deleted", { projectId, tagId });
  },

  /** Repeating the request is harmless. */
  async attach(taskId: string, tagId: string, userId: string) {
    const { projectId } = await accessService.requireTask(
      taskId,
      userId,
      "task:write",
    );
    await assertTagInProject(projectId, tagId);
    await tagRepository.attach(taskId, tagId);
    realtime.publish("task:updated", { projectId, taskId });
  },

  async detach(taskId: string, tagId: string, userId: string) {
    const { projectId } = await accessService.requireTask(
      taskId,
      userId,
      "task:write",
    );
    await tagRepository.detach(taskId, tagId);
    realtime.publish("task:updated", { projectId, taskId });
  },
};
