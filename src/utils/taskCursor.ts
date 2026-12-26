import z from "zod";
import { Priority } from "../../prisma/generated/enums";

/**
 * Keyset pagination: a cursor holds the sort value and id of the last task on a
 * page. Unlike an offset, or a cursor that points at a row, it stays correct
 * when tasks are added or deleted between two requests.
 */
const dateSchema = z.iso.datetime().pipe(z.coerce.date());

const cursorSchema = z.discriminatedUnion("sort", [
  z.object({ sort: z.literal("createdAt"), value: dateSchema, id: z.uuid() }),
  z.object({
    sort: z.literal("dueDate"),
    value: dateSchema.nullable(),
    id: z.uuid(),
  }),
  z.object({
    sort: z.literal("priority"),
    value: z.enum(Priority),
    id: z.uuid(),
  }),
]);

export type TaskCursor = z.output<typeof cursorSchema>;
export type TaskSort = TaskCursor["sort"];

type SortableTask = {
  id: string;
  createdAt: Date;
  dueDate: Date | null;
  priority: Priority;
};

export function createTaskCursor(task: SortableTask, sort: TaskSort): string {
  const cursor = { sort, value: task[sort], id: task.id };
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

/** Returns null when the cursor is malformed or was made for another sort. */
export function parseTaskCursor(
  value: string,
  sort: TaskSort,
): TaskCursor | null {
  try {
    const cursor = cursorSchema.parse(
      JSON.parse(Buffer.from(value, "base64url").toString()),
    );
    return cursor.sort === sort ? cursor : null;
  } catch {
    return null;
  }
}
