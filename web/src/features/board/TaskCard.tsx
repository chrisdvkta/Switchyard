import { useDraggable } from "@dnd-kit/core";
import type { Task } from "@/api/types";
import { SignalLamps } from "@/components/SignalLamps";
import { TagChip } from "@/components/TagChip";
import { UserAvatar } from "@/components/UserAvatar";
import { DueDate, TaskCounts } from "@/features/task/TaskMeta";
import { cn } from "@/lib/utils";

const cardClass =
  "grid w-full grid-cols-[auto_1fr] gap-x-3 rounded-lg border bg-card p-3 text-left";

function CardContent({ task }: { task: Task }) {
  const hasMeta =
    task.dueDate || task.commentCount || task.attachmentCount || task.assignee;
  return (
    <>
      <SignalLamps priority={task.priority} className="-mt-px" />
      <span className="grid min-w-0 gap-2">
        <span className="line-clamp-3 pt-0.5 leading-snug font-semibold [overflow-wrap:anywhere]">
          {task.title}
        </span>
        {task.tags.length > 0 ? (
          <span className="flex flex-wrap gap-1">
            {task.tags.map((tag) => (
              <TagChip key={tag.id} tag={tag} />
            ))}
          </span>
        ) : null}
        {hasMeta ? (
          <span className="flex min-h-6 items-center gap-3 text-sm text-muted-foreground">
            <DueDate task={task} />
            <TaskCounts task={task} />
            {task.assignee ? (
              <span className="ml-auto">
                <UserAvatar user={task.assignee} />
                <span className="sr-only">
                  Assigned to {task.assignee.name}
                </span>
              </span>
            ) : null}
          </span>
        ) : null}
      </span>
    </>
  );
}

export function TaskCard({
  task,
  canDrag,
  onOpen,
}: {
  task: Task;
  canDrag: boolean;
  onOpen: () => void;
}) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: task.id,
    data: { status: task.status },
    disabled: !canDrag,
  });
  return (
    <button
      type="button"
      ref={setNodeRef}
      {...(canDrag ? { ...attributes, ...listeners } : {})}
      onClick={onOpen}
      className={cn(
        cardClass,
        "touch-manipulation outline-none transition-[border-color,box-shadow] duration-150 hover:border-foreground/45 focus-visible:ring-3 focus-visible:ring-ring",
        isDragging && "opacity-35",
      )}
    >
      <CardContent task={task} />
    </button>
  );
}

/** What follows the pointer during a drag. */
export function TaskCardOverlay({ task }: { task: Task }) {
  return (
    <div
      className={cn(
        cardClass,
        "cursor-grabbing border-foreground/45 shadow-xl",
      )}
    >
      <CardContent task={task} />
    </div>
  );
}
