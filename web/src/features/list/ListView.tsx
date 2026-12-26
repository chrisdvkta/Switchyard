import type { Task } from "@/api/types";
import { SignalLamps } from "@/components/SignalLamps";
import { StatusGlyph } from "@/components/StatusGlyph";
import { TagChip } from "@/components/TagChip";
import { UserAvatar } from "@/components/UserAvatar";
import { DueDate, TaskCounts } from "@/features/task/TaskMeta";
import { statusLabels } from "@/lib/domain";

export function ListView({
  tasks,
  onOpenTask,
}: {
  tasks: Task[];
  onOpenTask: (taskId: string) => void;
}) {
  return (
    <ul className="mx-4 mb-6 divide-y overflow-hidden rounded-lg border bg-card sm:mx-6">
      {tasks.map((task) => (
        <li
          key={task.id}
          className="[content-visibility:auto] [contain-intrinsic-size:auto_3.5rem]"
        >
          <button
            type="button"
            onClick={() => onOpenTask(task.id)}
            className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 text-left outline-none hover:bg-accent/50 focus-visible:bg-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset md:grid-cols-[auto_minmax(0,1fr)_minmax(0,14rem)_8.5rem_9rem_1.75rem]"
          >
            <SignalLamps priority={task.priority} />
            <span className="truncate pt-0.5 font-semibold">{task.title}</span>
            <span className="hidden min-w-0 justify-end gap-1 overflow-hidden md:flex">
              {task.tags.map((tag) => (
                <TagChip key={tag.id} tag={tag} />
              ))}
            </span>
            <span className="hidden items-center gap-3 text-sm text-muted-foreground md:flex">
              <DueDate task={task} />
              <TaskCounts task={task} />
            </span>
            <span className="flex items-center gap-2 text-sm max-md:col-start-2 max-md:row-start-2">
              <StatusGlyph status={task.status} className="size-3.5" />
              <span className="pt-0.5">{statusLabels[task.status]}</span>
              <span className="ml-2 text-muted-foreground md:hidden">
                <DueDate task={task} />
              </span>
            </span>
            <span className="max-md:col-start-3 max-md:row-span-2 max-md:row-start-1">
              {task.assignee ? (
                <>
                  <UserAvatar user={task.assignee} />
                  <span className="sr-only">
                    Assigned to {task.assignee.name}
                  </span>
                </>
              ) : null}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
