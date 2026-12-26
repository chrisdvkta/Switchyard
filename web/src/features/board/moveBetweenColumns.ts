import type { KeyboardCoordinateGetter } from "@dnd-kit/core";
import { statuses } from "@/api/types";

/** Lets the arrow keys jump from column to column instead of by pixels. */
export const moveBetweenColumns: KeyboardCoordinateGetter = (
  event,
  { context, currentCoordinates },
) => {
  const step =
    event.code === "ArrowRight" ? 1 : event.code === "ArrowLeft" ? -1 : 0;
  if (step === 0) return undefined;
  event.preventDefault();

  const { over, active, droppableRects } = context;
  const fallback = active?.data.current?.status;
  const current = statuses.findIndex(
    (status) => status === (over?.id ?? fallback),
  );
  const target = statuses[current + step];
  const rect = target && droppableRects.get(target);
  return rect ? { x: rect.left, y: rect.top + 60 } : currentCoordinates;
};
