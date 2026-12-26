import {
  type Announcements,
  closestCorners,
  DndContext,
  type DragEndEvent,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { PlusIcon } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { type Status, statuses, type Task } from "@/api/types";
import { StatusGlyph } from "@/components/StatusGlyph";
import { Button } from "@/components/ui/button";
import { priorityColors, statusLabels } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { useSetTaskStatus } from "@/queries/tasks";
import { moveBetweenColumns } from "./moveBetweenColumns";
import { TaskCard, TaskCardOverlay } from "./TaskCard";

type BoardViewProps = {
  projectId: string;
  tasks: Task[];
  canEdit: boolean;
  /** The server has more tasks than the ones given. */
  hasMore: boolean;
  onOpenTask: (taskId: string) => void;
  onAddTask: (status: Status) => void;
};

const keyboardCodes = {
  // Enter is left alone: it opens the task.
  start: ["Space"],
  cancel: ["Escape"],
  end: ["Space", "Enter"],
};

const screenReaderInstructions = {
  draggable:
    "Press Enter to open the task. Press Space to pick it up, the left and right arrow keys to choose a track, Space to put it down, and Escape to cancel.",
};

export function BoardView({
  projectId,
  tasks,
  canEdit,
  hasMore,
  onOpenTask,
  onAddTask,
}: BoardViewProps) {
  const setStatus = useSetTaskStatus(projectId);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const draggedTask = tasks.find(({ id }) => id === draggedId);

  const tasksByStatus = useMemo(
    () => Map.groupBy(tasks, (task) => task.status),
    [tasks],
  );

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // A short press first, so that swiping still scrolls the board.
    useSensor(TouchSensor, {
      activationConstraint: { delay: 220, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      keyboardCodes,
      coordinateGetter: moveBetweenColumns,
    }),
  );

  const announcements = useMemo<Announcements>(() => {
    const title = (id: string | number) =>
      tasks.find((task) => task.id === id)?.title ?? "Task";
    const track = (id: string | number | undefined) =>
      id ? statusLabels[id as Status] : "no track";
    return {
      onDragStart: ({ active }) => `Picked up ${title(active.id)}.`,
      onDragOver: ({ active, over }) =>
        `${title(active.id)} is over ${track(over?.id)}.`,
      onDragEnd: ({ active, over }) =>
        over
          ? `${title(active.id)} was put on ${track(over.id)}.`
          : `${title(active.id)} went back.`,
      onDragCancel: ({ active }) => `${title(active.id)} went back.`,
    };
  }, [tasks]);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setDraggedId(null);
    const task = tasks.find(({ id }) => id === active.id);
    const status = statuses.find((candidate) => candidate === over?.id);
    if (task && status && task.status !== status) {
      setStatus.mutate({ taskId: task.id, status });
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={(args) => {
        // Without a pointer (keyboard) fall back to the nearest column.
        const underPointer = pointerWithin(args);
        return underPointer.length > 0 ? underPointer : closestCorners(args);
      }}
      accessibility={{ announcements, screenReaderInstructions }}
      onDragStart={({ active }) => setDraggedId(String(active.id))}
      onDragCancel={() => setDraggedId(null)}
      onDragEnd={handleDragEnd}
    >
      <div className="relative flex min-w-0 flex-1 snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pb-6 sm:snap-none sm:px-6">
        {statuses.map((status, i) => {
          const columnTasks = tasksByStatus.get(status) ?? [];
          return (
            <BoardColumn
              key={status}
              status={status}
              tasks={columnTasks}
              count={`${columnTasks.length}${hasMore ? "+" : ""}`}
              isFirst={i === 0}
              isLast={i === statuses.length - 1}
              onAdd={canEdit ? () => onAddTask(status) : undefined}
            >
              {columnTasks.map((task) => (
                <li key={task.id}>
                  <TaskCard
                    task={task}
                    canDrag={canEdit}
                    onOpen={() => onOpenTask(task.id)}
                  />
                </li>
              ))}
            </BoardColumn>
          );
        })}
      </div>
      <DragOverlay
        dropAnimation={{
          duration: 180,
          easing: "cubic-bezier(0.23, 1, 0.32, 1)",
        }}
      >
        {draggedTask ? <TaskCardOverlay task={draggedTask} /> : null}
      </DragOverlay>
    </DndContext>
  );
}

function BoardColumn({
  status,
  tasks,
  count,
  isFirst,
  isLast,
  onAdd,
  children,
}: {
  status: Status;
  tasks: Task[];
  count: string;
  isFirst: boolean;
  isLast: boolean;
  onAdd?: () => void;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const label = statusLabels[status];

  return (
    <section
      ref={setNodeRef}
      aria-label={`${label}, ${count} tasks`}
      className="flex w-[82vw] max-w-sm shrink-0 snap-start flex-col sm:w-72 sm:max-w-none lg:w-auto lg:min-w-60 lg:flex-1"
    >
      <div className="flex h-10 items-center gap-2 pr-2">
        <StatusGlyph status={status} />
        <h2 className="pt-0.5 font-bold">{label}</h2>
        <span className="pt-0.5 font-mono text-sm text-muted-foreground tabular-nums">
          {count}
        </span>
        {onAdd ? (
          <Button
            variant="ghost"
            size="icon-sm"
            className="ml-auto"
            onClick={onAdd}
            aria-label={`Add a task to ${label}`}
          >
            <PlusIcon />
          </Button>
        ) : null}
      </div>
      <TrackSection
        tasks={tasks}
        isOver={isOver}
        isFirst={isFirst}
        isLast={isLast}
      />
      <ul
        className={cn(
          "flex min-h-40 flex-1 flex-col gap-2 rounded-lg py-2 pr-2 transition-colors duration-150",
          isOver && "bg-primary/10",
        )}
      >
        {children}
        {tasks.length === 0 ? (
          <li className="rounded-lg border border-dashed border-input px-3 py-5 text-sm text-muted-foreground">
            Track is clear
          </li>
        ) : null}
      </ul>
    </section>
  );
}

const MAX_BLOCKS = 14;

/**
 * One section of the line that runs above all columns, as on a signal box
 * panel. Every task occupies one block, in the colour of its priority.
 */
function TrackSection({
  tasks,
  isOver,
  isFirst,
  isLast,
}: {
  tasks: Task[];
  isOver: boolean;
  isFirst: boolean;
  isLast: boolean;
}) {
  return (
    <div className="relative mb-1 h-5" aria-hidden="true">
      <span
        className={cn(
          "absolute top-1/2 h-1.5 -translate-y-1/2 transition-colors duration-150",
          isOver ? "bg-primary" : "bg-foreground",
          isFirst ? "left-0 rounded-l-full" : "left-0",
          isLast ? "right-2 rounded-r-full" : "right-0",
        )}
      />
      <span className="absolute inset-y-0 left-3 flex items-center gap-[3px]">
        {tasks.slice(0, MAX_BLOCKS).map((task) => (
          <span
            key={task.id}
            className="h-3 w-2.5 rounded-[2px] outline-2 outline-foreground"
            style={{ backgroundColor: priorityColors[task.priority] }}
          />
        ))}
      </span>
    </div>
  );
}
