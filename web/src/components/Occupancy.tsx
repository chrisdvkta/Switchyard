import type { Status } from "@/api/types";
import { statuses } from "@/api/types";
import { statusLabels } from "@/lib/domain";
import { cn } from "@/lib/utils";

/** How the tasks of a project are spread over the four tracks. */
export function Occupancy({
  counts,
  className,
}: {
  counts: Record<Status, number>;
  className?: string;
}) {
  const largest = Math.max(1, ...Object.values(counts));
  return (
    <dl className={cn("grid grid-cols-4 gap-3", className)}>
      {statuses.map((status) => (
        <div key={status} className="flex flex-col-reverse gap-1.5">
          <dt className="truncate text-xs text-board-muted">
            {statusLabels[status]}
          </dt>
          <dd>
            <span className="font-mono text-xl leading-none font-semibold tabular-nums">
              {counts[status]}
            </span>
            <span
              className="mt-1 block h-1 rounded-full bg-board-text/15"
              aria-hidden="true"
            >
              <span
                className="block h-full rounded-full bg-board-text"
                style={{ width: `${(counts[status] / largest) * 100}%` }}
              />
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
