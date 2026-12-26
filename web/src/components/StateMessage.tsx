import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Used for empty lists, missing pages and failures. */
export function StateMessage({
  title,
  children,
  action,
  className,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-lg border border-dashed border-input p-6 sm:p-10",
        className,
      )}
    >
      <h2 className="text-xl font-bold">{title}</h2>
      {children ? (
        <p className="max-w-prose text-muted-foreground">{children}</p>
      ) : null}
      {action}
    </div>
  );
}

export function ErrorMessage({
  error,
  onRetry,
  className,
}: {
  error: Error;
  onRetry: () => void;
  className?: string;
}) {
  return (
    <div role="alert" className={className}>
      <StateMessage
        title="This did not load"
        action={<Button onClick={onRetry}>Try again</Button>}
      >
        {error.message}
      </StateMessage>
    </div>
  );
}
