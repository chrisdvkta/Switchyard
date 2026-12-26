import { CalendarIcon, MessageSquareIcon, PaperclipIcon } from "lucide-react";
import type { Task } from "@/api/types";
import { isOverdue } from "@/lib/domain";
import { formatDay } from "@/lib/format";
import { cn } from "@/lib/utils";

export function DueDate({ task }: { task: Task }) {
  if (!task.dueDate) return null;
  const overdue = isOverdue(task);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap",
        overdue && "font-semibold text-destructive",
      )}
    >
      <CalendarIcon className="mb-px size-3.5" aria-hidden="true" />
      <span className="sr-only">{overdue ? "Overdue since" : "Due"}</span>
      {formatDay(task.dueDate)}
    </span>
  );
}

export function TaskCounts({ task }: { task: Task }) {
  return (
    <>
      {task.commentCount > 0 ? (
        <span className="inline-flex items-center gap-1">
          <MessageSquareIcon className="mb-px size-3.5" aria-hidden="true" />
          {task.commentCount}
          <span className="sr-only">
            {task.commentCount === 1 ? "comment" : "comments"}
          </span>
        </span>
      ) : null}
      {task.attachmentCount > 0 ? (
        <span className="inline-flex items-center gap-1">
          <PaperclipIcon className="mb-px size-3.5" aria-hidden="true" />
          {task.attachmentCount}
          <span className="sr-only">
            {task.attachmentCount === 1 ? "file" : "files"}
          </span>
        </span>
      ) : null}
    </>
  );
}
