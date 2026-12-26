import type { Prisma } from "../../prisma/generated/client";
import { prisma } from "../lib/prisma";
import { publicUserSelect } from "./userRepository";

const include = { uploader: { select: publicUserSelect } };

export type AttachmentWithUploader = Prisma.AttachmentGetPayload<{
  include: typeof include;
}>;

async function findPaths(where: Prisma.AttachmentWhereInput) {
  const attachments = await prisma.attachment.findMany({
    where,
    select: { storagePath: true },
  });
  return attachments.map(({ storagePath }) => storagePath);
}

export const attachmentRepository = {
  create(data: Prisma.AttachmentUncheckedCreateInput) {
    return prisma.attachment.create({ data, include });
  },

  findByTask(taskId: string) {
    return prisma.attachment.findMany({
      where: { taskId },
      include,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
  },

  findOne(taskId: string, attachmentId: string) {
    return prisma.attachment.findFirst({ where: { id: attachmentId, taskId } });
  },

  async delete(id: string) {
    await prisma.attachment.delete({ where: { id } });
  },

  // Rows disappear with their task, project or owner. The files do not, so the
  // services collect these paths first.
  findPathsByTask: (taskId: string) => findPaths({ taskId }),
  findPathsByProject: (projectId: string) => findPaths({ task: { projectId } }),
  findPathsByProjectOwner: (ownerId: string) =>
    findPaths({ task: { project: { ownerId } } }),
};
