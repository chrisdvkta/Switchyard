import type { Request, Response } from "express";
import { currentUser } from "../middlewares/requireAuth";
import type { ProjectParams } from "../schemas/project";
import type {
  TaskCreateInput,
  TaskListQuery,
  TaskParams,
  TaskUpdateInput,
} from "../schemas/task";
import { taskService } from "../services/taskService";

export const taskController = {
  async create(
    { params, body }: { params: ProjectParams; body: TaskCreateInput },
    req: Request,
    res: Response,
  ) {
    const task = await taskService.create(
      params.projectId,
      currentUser(req).id,
      body,
    );
    res.status(201).json({ task });
  },

  async list(
    { params, query }: { params: ProjectParams; query: TaskListQuery },
    req: Request,
    res: Response,
  ) {
    const page = await taskService.list(
      params.projectId,
      currentUser(req).id,
      query,
    );
    res.status(200).json(page);
  },

  async get({ params }: { params: TaskParams }, req: Request, res: Response) {
    const task = await taskService.get(
      params.projectId,
      params.taskId,
      currentUser(req).id,
    );
    res.status(200).json({ task });
  },

  /** Also serves /assign and /status, which only accept their own field. */
  async update(
    { params, body }: { params: TaskParams; body: TaskUpdateInput },
    req: Request,
    res: Response,
  ) {
    const task = await taskService.update(
      params.projectId,
      params.taskId,
      currentUser(req).id,
      body,
    );
    res.status(200).json({ task });
  },

  async delete(
    { params }: { params: TaskParams },
    req: Request,
    res: Response,
  ) {
    await taskService.delete(
      params.projectId,
      params.taskId,
      currentUser(req).id,
    );
    res.sendStatus(204);
  },
};
