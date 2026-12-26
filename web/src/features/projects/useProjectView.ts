import { useMemo } from "react";
import { useSearchParams } from "react-router";
import type { TaskFilters } from "@/queries/tasks";

export const views = ["board", "list", "yard"] as const;
export type View = (typeof views)[number];

export const filterNames = [
  "q",
  "status",
  "priority",
  "assigneeId",
  "tagId",
  "dueFrom",
  "dueTo",
] as const;
export type FilterName = (typeof filterNames)[number];

const sorts = ["createdAt", "dueDate", "priority"] as const;

function oneOf<T extends string>(value: string | null, allowed: readonly T[]) {
  return allowed.find((candidate) => candidate === value);
}

/**
 * The view, filters and open task live in the address, so a link or a reload
 * shows the same thing.
 */
export function useProjectView() {
  const [params, setParams] = useSearchParams();

  const filters = useMemo<TaskFilters>(() => {
    const active: TaskFilters = {
      sort: oneOf(params.get("sort"), sorts) ?? "createdAt",
      order: oneOf(params.get("order"), ["asc", "desc"]) ?? "desc",
    };
    for (const name of filterNames) {
      const value = params.get(name);
      if (value) active[name] = value;
    }
    return active;
  }, [params]);

  const update = (
    changes: Record<string, string | null>,
    options?: { replace: boolean },
  ) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [name, value] of Object.entries(changes)) {
        if (value) next.set(name, value);
        else next.delete(name);
      }
      return next;
    }, options);

  return {
    view: oneOf(params.get("view"), views) ?? "board",
    filters,
    activeFilterCount: filterNames.filter((name) => params.has(name)).length,
    openTaskId: params.get("task"),
    setView: (view: View) => update({ view: view === "board" ? null : view }),
    setFilters: (changes: Record<string, string | null>) =>
      update(changes, { replace: true }),
    clearFilters: () =>
      update(Object.fromEntries(filterNames.map((name) => [name, null])), {
        replace: true,
      }),
    openTask: (taskId: string) => update({ task: taskId }),
    closeTask: () => update({ task: null }),
  };
}
