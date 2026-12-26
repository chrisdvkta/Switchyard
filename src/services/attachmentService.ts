import {
  ForbiddenError,
  NotFoundError,
  UnsupportedMediaTypeError,
} from "../errors";
import { removeStoredFiles, storage } from "../lib/storage";
import { can } from "../policies/projectPolicy";
import { realtime } from "../realtime/publisher";
import {
  type AttachmentWithUploader,
  attachmentRepository,
} from "../repositories/attachmentRepository";
import { allowedFileTypes, detectFileType } from "../utils/fileType";
import { accessService } from "./accessService";

type UploadedFile = { name: string; content: Buffer };

/** Replaces the internal storage path with an authenticated download address. */
function toAttachment({
  storagePath: _,
  ...attachment
}: AttachmentWithUploader) {
  return {
    ...attachment,
    url: `/api/tasks/${attachment.taskId}/attachments/${attachment.id}/download`,
  };
}

async function requireAttachment(taskId: string, attachmentId: string) {
  const attachment = await attachmentRepository.findOne(taskId, attachmentId);
  if (!attachment) {
    throw new NotFoundError("Attachment not found");
  }
  return attachment;
}

export const attachmentService = {
  /** Checked before the body is read, so outsiders cannot make us buffer files. */
  async assertCanUpload(taskId: string, userId: string) {
    await accessService.requireTask(taskId, userId, "attachment:write");
  },

  async create(taskId: string, userId: string, file: UploadedFile) {
    const { projectId } = await accessService.requireTask(
      taskId,
      userId,
      "attachment:write",
    );
    const mimeType = detectFileType(file.content);
    if (!mimeType) {
      throw new UnsupportedMediaTypeError(
        `Only ${allowedFileTypes} files are allowed`,
      );
    }

    const storagePath = `tasks/${taskId}/${crypto.randomUUID()}`;
    await storage.save(storagePath, file.content, mimeType);

    try {
      const attachment = await attachmentRepository.create({
        fileName: file.name,
        mimeType,
        size: file.content.length,
        storagePath,
        taskId,
        uploaderId: userId,
      });
      realtime.publish("attachment:added", { projectId, taskId });
      return toAttachment(attachment);
    } catch (error) {
      await removeStoredFiles([storagePath]);
      throw error;
    }
  },

  async list(taskId: string, userId: string) {
    await accessService.requireTask(taskId, userId);
    const attachments = await attachmentRepository.findByTask(taskId);
    return attachments.map(toAttachment);
  },

  async download(taskId: string, attachmentId: string, userId: string) {
    await accessService.requireTask(taskId, userId);
    const attachment = await requireAttachment(taskId, attachmentId);
    return {
      fileName: attachment.fileName,
      mimeType: attachment.mimeType,
      content: await storage.read(attachment.storagePath),
    };
  },

  async delete(taskId: string, attachmentId: string, userId: string) {
    const { projectId, role } = await accessService.requireTask(
      taskId,
      userId,
      "attachment:write",
    );
    const attachment = await requireAttachment(taskId, attachmentId);
    if (attachment.uploaderId !== userId && !can(role, "attachment:moderate")) {
      throw new ForbiddenError(
        "Only the uploader, an admin or the owner can delete this file",
      );
    }

    await attachmentRepository.delete(attachmentId);
    realtime.publish("attachment:deleted", { projectId, taskId });
    await removeStoredFiles([attachment.storagePath]);
  },
};
