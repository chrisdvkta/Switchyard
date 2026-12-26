import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg
        viewBox="0 0 30 20"
        className="h-5 w-auto shrink-0"
        aria-hidden="true"
      >
        <path
          d="M1 16h28M7 16c8 0 8-12 16-12h2"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="25.5" cy="4" r="3.5" fill="var(--priority-urgent)" />
      </svg>
      <span className="pt-0.5 text-lg leading-none font-extrabold tracking-tight">
        Switchyard
      </span>
    </span>
  );
}
