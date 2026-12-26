import type { ReactNode } from "react";

export function SettingsSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-4 border-t border-foreground/40 pt-4">
      <h2 className="text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}
