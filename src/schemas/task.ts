import z from "zod";

export const taskStatusSchema = z.enum([
  "TODO",
  "IN_PROGRESS",
  "IN_REVIEW",
  "DONE",
]);

export const taskPrioritySchema = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);

export const taskParamsSchema = z
  .object({
    projectId: z.uuid("Invalid project id"),
    taskId: z.uuid("Invalid task id"),
  })
  .strict();

export const taskSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required"),
    description: z.string().trim().optional(),
    status: taskStatusSchema,
    priority: taskPrioritySchema,
    dueDate: z.iso.datetime({ offset: true }).pipe(z.coerce.date()).optional(),
    assigneeId: z.uuid("Invalid assignee id").optional(),
  })
  .strict();

export const taskUpdateSchema = taskSchema
  .partial()
  .extend({
    assigneeId: z.uuid("Invalid assignee id").nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required.",
  })
  .strict();

export const taskCommentSchema = z
  .object({
    content: z.string().trim().min(1, "Content required"),
  })
  .strict();

export const taskIdSchema = z
  .object({
    taskId: z.uuid("Invalid task id"),
  })
  .strict();

export const commentParamsSchema = taskIdSchema
  .extend({
    commentId: z.uuid("Invalid comment id"),
  })
  .strict();

export const commentUpdateSchema = taskCommentSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export type TaskCommentInput = z.infer<typeof taskCommentSchema>;
export type CommentUpdateInput = z.infer<typeof commentUpdateSchema>;
export type TaskUpdateInput = z.infer<typeof taskUpdateSchema>;
export type TaskInput = z.infer<typeof taskSchema>;
