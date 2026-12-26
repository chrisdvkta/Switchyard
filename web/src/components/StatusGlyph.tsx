import type { Status } from "@/api/types";
import { cn } from "@/lib/utils";

const progress: Record<Status, number> = {
  TODO: 0,
  IN_PROGRESS: 0.4,
  IN_REVIEW: 0.75,
  DONE: 1,
};

const CIRCUMFERENCE = 2 * Math.PI * 3;

/** Fills up as the task advances. Always shown next to the status name. */
export function StatusGlyph({
  status,
  className,
}: {
  status: Status;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={cn("size-4 shrink-0 -rotate-90", className)}
      aria-hidden="true"
    >
      <circle
        cx="8"
        cy="8"
        r="7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <circle
        cx="8"
        cy="8"
        r="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeDasharray={`${progress[status] * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
      />
    </svg>
  );
}
