import type { Request, Response } from "express";
import { currentUser } from "../middlewares/requireAuth";
import type { ProjectParams } from "../schemas/project";
import type { TagCreateInput, TagParams, TaskTagParams } from "../schemas/tag";
import { tagService } from "../services/tagService";

export const tagController = {
  async create(
    { params, body }: { params: ProjectParams; body: TagCreateInput },
    req: Request,
    res: Response,
  ) {
    const tag = await tagService.create(
      params.projectId,
      currentUser(req).id,
      body,
    );
    res.status(201).json({ tag });
  },

  async list(
    { params }: { params: ProjectParams },
    req: Request,
    res: Response,
  ) {
    const tags = await tagService.list(params.projectId, currentUser(req).id);
    res.status(200).json({ tags });
  },

  async delete({ params }: { params: TagParams }, req: Request, res: Response) {
    await tagService.delete(
      params.projectId,
      params.tagId,
      currentUser(req).id,
    );
    res.sendStatus(204);
  },

  async attach(
    { params }: { params: TaskTagParams },
    req: Request,
    res: Response,
  ) {
    await tagService.attach(params.taskId, params.tagId, currentUser(req).id);
    res.sendStatus(204);
  },

  async detach(
    { params }: { params: TaskTagParams },
    req: Request,
    res: Response,
  ) {
    await tagService.detach(params.taskId, params.tagId, currentUser(req).id);
    res.sendStatus(204);
  },
};
