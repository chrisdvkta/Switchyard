import z from "zod";
import { Priority, Status } from "../../prisma/generated/enums";
import { parseTaskCursor } from "../utils/taskCursor";
import { projectParamsSchema } from "./project";

const statusSchema = z.enum(Status);
const prioritySchema = z.enum(Priority);
const dateTimeSchema = z.iso
  .datetime({ offset: true, error: "Use an ISO 8601 date and time" })
  .pipe(z.coerce.date());

export const taskParamsSchema = projectParamsSchema.extend({
  taskId: z.uuid("Invalid task id"),
});

export const taskIdParamsSchema = taskParamsSchema.pick({ taskId: true });

const titleSchema = z.string().trim().min(1, "Title is required").max(200);
const descriptionSchema = z.string().trim().max(10_000);
const assigneeIdSchema = z.uuid("Invalid assignee id").nullable();

export const taskCreateSchema = z.strictObject({
  title: titleSchema,
  description: descriptionSchema.nullable().optional(),
  status: statusSchema.default("TODO"),
  priority: prioritySchema.default("MEDIUM"),
  dueDate: dateTimeSchema.nullable().optional(),
  assigneeId: assigneeIdSchema.optional(),
});

// Written out instead of taskCreateSchema.partial(): that would keep the
// defaults, and a title change would silently reset the status and priority.
export const taskUpdateSchema = z
  .strictObject({
    title: titleSchema.optional(),
    description: descriptionSchema.nullable().optional(),
    status: statusSchema.optional(),
    priority: prioritySchema.optional(),
    dueDate: dateTimeSchema.nullable().optional(),
    assigneeId: assigneeIdSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const taskAssignSchema = z.strictObject({
  assigneeId: assigneeIdSchema,
});

export const taskStatusUpdateSchema = z.strictObject({ status: statusSchema });

/** Accepts `?status=TODO,DONE` as well as `?status=TODO&status=DONE`. */
const listOf = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.split(",") : value),
    z.array(item).min(1),
  );

export const taskListQuerySchema = z
  .object({
    status: listOf(statusSchema).optional(),
    priority: listOf(prioritySchema).optional(),
    assigneeId: z.union([z.uuid(), z.literal("none")]).optional(),
    tagId: z.uuid().optional(),
    dueFrom: dateTimeSchema.optional(),
    dueTo: dateTimeSchema.optional(),
    q: z.string().trim().min(1).max(100).optional(),
    sort: z.enum(["createdAt", "dueDate", "priority"]).default("createdAt"),
    order: z.enum(["asc", "desc"]).default("desc"),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    cursor: z.string().max(500).optional(),
  })
  .transform((query, context) => {
    if (query.cursor === undefined) return { ...query, cursor: undefined };

    const cursor = parseTaskCursor(query.cursor, query.sort);
    if (!cursor) {
      context.addIssue({
        code: "custom",
        path: ["cursor"],
        message: "Invalid cursor for this sort order",
      });
      return z.NEVER;
    }
    return { ...query, cursor };
  });

export type TaskParams = z.infer<typeof taskParamsSchema>;
export type TaskIdParams = z.infer<typeof taskIdParamsSchema>;
export type TaskCreateInput = z.infer<typeof taskCreateSchema>;
export type TaskUpdateInput = z.infer<typeof taskUpdateSchema>;
export type TaskListQuery = z.infer<typeof taskListQuerySchema>;
