import type { NextFunction, Request, Response } from "express";
import { ValidationError } from "../errors";
import { currentUser } from "../middlewares/requireAuth";
import type { AttachmentParams } from "../schemas/attachment";
import type { TaskIdParams } from "../schemas/task";
import { attachmentService } from "../services/attachmentService";

export const attachmentController = {
  async authorizeUpload(
    { params }: { params: TaskIdParams },
    req: Request,
    _res: Response,
    next: NextFunction,
  ) {
    await attachmentService.assertCanUpload(params.taskId, currentUser(req).id);
    next();
  },

  async create(
    { params }: { params: TaskIdParams },
    req: Request,
    res: Response,
  ) {
    if (!req.file) {
      throw new ValidationError('Send one file in the "file" field');
    }
    const attachment = await attachmentService.create(
      params.taskId,
      currentUser(req).id,
      { name: req.file.originalname, content: req.file.buffer },
    );
    res.status(201).json({ attachment });
  },

  async list(
    { params }: { params: TaskIdParams },
    req: Request,
    res: Response,
  ) {
    const attachments = await attachmentService.list(
      params.taskId,
      currentUser(req).id,
    );
    res.status(200).json({ attachments });
  },

  async download(
    { params }: { params: AttachmentParams },
    req: Request,
    res: Response,
  ) {
    const file = await attachmentService.download(
      params.taskId,
      params.attachmentId,
      currentUser(req).id,
    );
    res.attachment(file.fileName);
    res.type(file.mimeType);
    res.set("Cache-Control", "private, max-age=3600");
    res.send(file.content);
  },

  async delete(
    { params }: { params: AttachmentParams },
    req: Request,
    res: Response,
  ) {
    await attachmentService.delete(
      params.taskId,
      params.attachmentId,
      currentUser(req).id,
    );
    res.sendStatus(204);
  },
};
