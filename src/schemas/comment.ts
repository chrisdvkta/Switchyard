import z from "zod";
import { taskIdParamsSchema } from "./task";

export const commentParamsSchema = taskIdParamsSchema.extend({
  commentId: z.uuid("Invalid comment id"),
});

export const commentBodySchema = z.strictObject({
  content: z.string().trim().min(1, "Write something first").max(5000),
});

export type CommentParams = z.infer<typeof commentParamsSchema>;
export type CommentInput = z.infer<typeof commentBodySchema>;
