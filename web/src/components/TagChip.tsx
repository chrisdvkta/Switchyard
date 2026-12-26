import type { Tag } from "@/api/types";
import { cn } from "@/lib/utils";

export function TagChip({ tag, className }: { tag: Tag; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-40 items-center gap-1.5 rounded-sm border bg-background/60 px-1.5 pt-1 pb-0.5 text-xs leading-none font-medium",
        className,
      )}
    >
      <span
        className="mb-px size-2 shrink-0 rounded-full"
        style={{ backgroundColor: tag.color }}
      />
      <span className="truncate">{tag.name}</span>
    </span>
  );
}
