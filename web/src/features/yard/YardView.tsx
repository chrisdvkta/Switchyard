import { useMemo, useState } from "react";
import { statuses, type Task } from "@/api/types";
import { SignalLamps } from "@/components/SignalLamps";
import { StateMessage } from "@/components/StateMessage";
import { StatusGlyph } from "@/components/StatusGlyph";
import { priorityColors, statusLabels } from "@/lib/domain";
import YardCanvas from "./YardCanvas";
import { TRACK_CAPACITY } from "./yardGeometry";

type Hover = { id: string; x: number; y: number };

export default function YardView({
  tasks,
  hasMore,
  onOpenTask,
}: {
  tasks: Task[];
  /** The server has more tasks than the ones given. */
  hasMore: boolean;
  onOpenTask: (taskId: string) => void;
}) {
  const [hover, setHover] = useState<Hover | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);

  const wagons = useMemo(
    () =>
      tasks.map((task) => ({
        id: task.id,
        track: statuses.indexOf(task.status),
        color: priorityColors[task.priority],
      })),
    [tasks],
  );
  const hoveredTask = tasks.find((task) => task.id === hover?.id);
  const focusedTask = tasks.find((task) => task.id === focusedId);

  if (!isSupported) {
    return (
      <StateMessage className="m-4 sm:m-6" title="The yard needs WebGL">
        This browser cannot draw 3D graphics. The board and the list show the
        same tasks.
      </StateMessage>
    );
  }

  return (
    <section
      aria-label="Yard"
      className="relative min-h-[26rem] flex-1 overflow-hidden border-t bg-(--yard-ground)"
    >
      <YardCanvas
        interactive
        wagons={wagons}
        highlightedId={focusedId ?? hover?.id ?? null}
        onSelect={onOpenTask}
        onHover={(id, x, y) => setHover(id ? { id, x, y } : null)}
        onUnsupported={() => setIsSupported(false)}
      />

      <ol className="pointer-events-none absolute top-4 left-4 grid gap-1 rounded-lg bg-board px-4 py-3 text-sm text-board-text sm:left-6">
        {statuses.map((status, i) => {
          const count = tasks.filter((task) => task.status === status).length;
          return (
            <li key={status} className="flex items-center gap-2.5">
              <span className="w-3 font-mono text-board-muted">{i + 1}</span>
              <StatusGlyph status={status} className="size-3.5" />
              <span className="pt-0.5">{statusLabels[status]}</span>
              <span className="ml-auto pl-4 font-mono tabular-nums">
                {count}
                {hasMore ? "+" : ""}
              </span>
              {count > TRACK_CAPACITY ? (
                <span className="text-board-muted">
                  ({TRACK_CAPACITY} shown)
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>

      <p className="pointer-events-none absolute right-4 bottom-3 text-sm text-muted-foreground sm:right-6">
        Select a wagon to open its task. Drag to look around.
      </p>

      {/* The wagons, for keyboards and screen readers. */}
      <ul className="sr-only">
        {tasks.map((task) => (
          <li key={task.id}>
            <button
              type="button"
              onClick={() => onOpenTask(task.id)}
              onFocus={() => setFocusedId(task.id)}
              onBlur={() => setFocusedId(null)}
            >
              {task.title}, {statusLabels[task.status]}
            </button>
          </li>
        ))}
      </ul>
      {focusedTask ? (
        <div className="pointer-events-none absolute bottom-4 left-4 sm:left-6">
          <WagonLabel task={focusedTask} />
        </div>
      ) : null}

      {hoveredTask && hover ? (
        <div
          className="pointer-events-none absolute top-0 left-0"
          style={{
            transform: `translate(${hover.x}px, ${hover.y}px) translate(-50%, calc(-100% - 18px))`,
          }}
        >
          <WagonLabel task={hoveredTask} />
        </div>
      ) : null}
    </section>
  );
}

function WagonLabel({ task }: { task: Task }) {
  return (
    <div className="flex w-max max-w-72 items-center gap-2.5 rounded-lg border bg-popover px-3 py-2 shadow-lg">
      <SignalLamps priority={task.priority} />
      <span className="grid">
        <span className="line-clamp-2 font-semibold">{task.title}</span>
        <span className="text-sm text-muted-foreground">
          {task.assignee?.name ?? "Unassigned"}
        </span>
      </span>
    </div>
  );
}
