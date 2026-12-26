import { type Priority, priorities } from "@/api/types";
import { priorityColors, priorityLabels } from "@/lib/domain";
import { cn } from "@/lib/utils";

/**
 * A priority as a four-lamp signal, most urgent on top. The position of the lit
 * lamp carries the meaning too, so it does not depend on seeing colour.
 */
export function SignalLamps({
  priority,
  decorative = false,
  className,
}: {
  priority: Priority;
  /** Set when the priority is also written next to the lamps. */
  decorative?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 10 28"
      className={cn("h-7 w-auto shrink-0", className)}
      role="img"
      aria-label={`${priorityLabels[priority]} priority`}
      aria-hidden={decorative}
    >
      <rect
        x="0.5"
        y="0.5"
        width="9"
        height="27"
        rx="3"
        fill="oklch(0.2 0.02 165)"
        className="dark:stroke-foreground/35"
      />
      {priorities.map((level, i) => {
        const isLit = level === priority;
        return (
          <circle
            key={level}
            cx="5"
            cy={5 + i * 6}
            r={isLit ? 3 : 1.4}
            fill={isLit ? priorityColors[level] : "oklch(0.48 0.02 165)"}
          />
        );
      })}
    </svg>
  );
}
