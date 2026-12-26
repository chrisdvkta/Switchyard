import type { Request, Response } from "express";
import { currentUser } from "../middlewares/requireAuth";
import type {
  MemberAddInput,
  MemberParams,
  MemberUpdateInput,
  ProjectCreateInput,
  ProjectParams,
  ProjectUpdateInput,
} from "../schemas/project";
import { projectService } from "../services/projectService";

export const projectController = {
  async create(
    { body }: { body: ProjectCreateInput },
    req: Request,
    res: Response,
  ) {
    const project = await projectService.create(currentUser(req).id, body);
    res.status(201).json({ project });
  },

  async list(req: Request, res: Response) {
    const projects = await projectService.list(currentUser(req).id);
    res.status(200).json({ projects });
  },

  async get(
    { params }: { params: ProjectParams },
    req: Request,
    res: Response,
  ) {
    const project = await projectService.get(
      params.projectId,
      currentUser(req).id,
    );
    res.status(200).json({ project });
  },

  async update(
    { params, body }: { params: ProjectParams; body: ProjectUpdateInput },
    req: Request,
    res: Response,
  ) {
    const project = await projectService.update(
      params.projectId,
      currentUser(req).id,
      body,
    );
    res.status(200).json({ project });
  },

  async delete(
    { params }: { params: ProjectParams },
    req: Request,
    res: Response,
  ) {
    await projectService.delete(params.projectId, currentUser(req).id);
    res.sendStatus(204);
  },

  async addMember(
    { params, body }: { params: ProjectParams; body: MemberAddInput },
    req: Request,
    res: Response,
  ) {
    const member = await projectService.addMember(
      params.projectId,
      currentUser(req).id,
      body,
    );
    res.status(201).json({ member });
  },

  async updateMemberRole(
    { params, body }: { params: MemberParams; body: MemberUpdateInput },
    req: Request,
    res: Response,
  ) {
    const member = await projectService.updateMemberRole(
      params.projectId,
      currentUser(req).id,
      params.userId,
      body.role,
    );
    res.status(200).json({ member });
  },

  async removeMember(
    { params }: { params: MemberParams },
    req: Request,
    res: Response,
  ) {
    await projectService.removeMember(
      params.projectId,
      currentUser(req).id,
      params.userId,
    );
    res.sendStatus(204);
  },
};
