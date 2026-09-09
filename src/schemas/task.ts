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

export type TaskInput = z.infer<typeof taskSchema>;
