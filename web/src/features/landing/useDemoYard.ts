import { useEffect, useState } from "react";
import { type Priority, statuses } from "@/api/types";
import { priorityColors, statusLabels } from "@/lib/domain";

type DemoTask = {
  id: string;
  title: string;
  track: number;
  priority: Priority;
};

const START: [title: string, track: number, priority: Priority][] = [
  ["Fix login redirect", 0, "URGENT"],
  ["Write release notes", 0, "LOW"],
  ["Export to CSV", 0, "MEDIUM"],
  ["Retry failed emails", 0, "HIGH"],
  ["Dark theme", 0, "LOW"],
  ["Paginate search", 0, "MEDIUM"],
  ["Upgrade database", 1, "HIGH"],
  ["Invite flow", 1, "MEDIUM"],
  ["Audit log", 1, "LOW"],
  ["Rate limit login", 2, "URGENT"],
  ["New empty states", 2, "MEDIUM"],
  ["Set up backups", 3, "HIGH"],
  ["Password reset", 3, "MEDIUM"],
  ["Team settings", 3, "LOW"],
  ["First deploy", 3, "HIGH"],
];

const initialTasks: DemoTask[] = START.map(([title, track, priority], i) => ({
  id: String(i),
  title,
  track,
  priority,
}));

const STEP_MS = 3200;
const LAST_TRACK = statuses.length - 1;

/** Moves the longest-waiting task of a changing track one status further. */
function advance(tasks: DemoTask[], step: number): DemoTask[] {
  const from = [1, 0, 2, 0][step % 4] ?? 0;
  const moving = tasks.find((task) => task.track === from);
  if (!moving) return tasks;

  const rest = tasks.filter((task) => task !== moving);
  const next = [...rest, { ...moving, track: moving.track + 1 }];

  // Once the last track is full, its oldest wagon starts again as new work.
  const done = next.filter((task) => task.track === LAST_TRACK);
  const oldest = done[0];
  if (done.length <= 7 || !oldest) return next;
  return next
    .filter((task) => task !== oldest)
    .concat({ ...oldest, id: `${oldest.id}+`, track: 0 });
}

/** An imaginary team at work, for the landing page. */
export function useDemoYard() {
  const [{ tasks }, setState] = useState({ tasks: initialTasks, step: 0 });

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setState(({ tasks, step }) => ({
        tasks: advance(tasks, step),
        step: step + 1,
      }));
    }, STEP_MS);
    return () => clearInterval(timer);
  }, []);

  const latest = tasks.findLast((task) => task.track > 0);
  return {
    wagons: tasks.map(({ id, track, priority }) => ({
      id,
      track,
      color: priorityColors[priority],
    })),
    latestTitle: latest?.title ?? "",
    latestStatus: statusLabels[statuses[latest?.track ?? 0] ?? "TODO"],
  };
}
