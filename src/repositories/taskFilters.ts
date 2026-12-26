import type { Prisma } from "../../prisma/generated/client";
import { Priority } from "../../prisma/generated/enums";
import type { TaskListQuery } from "../schemas/task";
import type { TaskCursor } from "../utils/taskCursor";

type SortOrder = TaskListQuery["order"];

const prioritiesAscending = Object.values(Priority);

export function taskFilters(
  projectId: string,
  query: TaskListQuery,
): Prisma.TaskWhereInput {
  return {
    projectId,
    status: query.status && { in: query.status },
    priority: query.priority && { in: query.priority },
    assigneeId: query.assigneeId === "none" ? null : query.assigneeId,
    taskTags: query.tagId ? { some: { tagId: query.tagId } } : undefined,
    dueDate:
      query.dueFrom || query.dueTo
        ? { gte: query.dueFrom, lte: query.dueTo }
        : undefined,
    title: query.q ? { contains: query.q, mode: "insensitive" } : undefined,
    AND: query.cursor && tasksAfter(query.cursor, query.order),
  };
}

export function taskOrder(
  sort: TaskListQuery["sort"],
  order: SortOrder,
): Prisma.TaskOrderByWithRelationInput[] {
  const bySortField =
    sort === "dueDate"
      ? { dueDate: { sort: order, nulls: "last" as const } }
      : { [sort]: order };
  // The id makes the order total, so equal values never repeat or skip a task.
  return [bySortField, { id: order }];
}

/** Everything that sorts behind the cursor. Must mirror `taskOrder`. */
function tasksAfter(
  cursor: TaskCursor,
  order: SortOrder,
): Prisma.TaskWhereInput {
  const beyond = <T>(value: T) =>
    order === "asc" ? { gt: value } : { lt: value };
  const id = beyond(cursor.id);

  switch (cursor.sort) {
    case "createdAt":
      return {
        OR: [
          { createdAt: beyond(cursor.value) },
          { createdAt: cursor.value, id },
        ],
      };
    case "dueDate":
      if (cursor.value === null) return { dueDate: null, id };
      return {
        OR: [
          { dueDate: beyond(cursor.value) },
          { dueDate: cursor.value, id },
          { dueDate: null },
        ],
      };
    case "priority": {
      // Prisma has no gt/lt for enums, so list the priorities that follow.
      const position = prioritiesAscending.indexOf(cursor.value);
      const following =
        order === "asc"
          ? prioritiesAscending.slice(position + 1)
          : prioritiesAscending.slice(0, position);
      return {
        OR: [{ priority: { in: following } }, { priority: cursor.value, id }],
      };
    }
  }
}
