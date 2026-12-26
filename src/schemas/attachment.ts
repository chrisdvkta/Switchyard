import z from "zod";
import { taskIdParamsSchema } from "./task";

export const attachmentParamsSchema = taskIdParamsSchema.extend({
  attachmentId: z.uuid("Invalid attachment id"),
});

export type AttachmentParams = z.infer<typeof attachmentParamsSchema>;
