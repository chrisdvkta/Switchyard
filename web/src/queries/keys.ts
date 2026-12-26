import type { TaskFilters } from "./tasks";

/** Keys are nested, so invalidating a prefix refreshes everything below it. */
export const keys = {
  me: ["me"] as const,
  user: (id: string) => ["user", id] as const,
  userSearch: (q: string) => ["user-search", q] as const,
  projects: ["projects"] as const,
  project: (id: string) => ["project", id] as const,
  projectDetail: (id: string) => ["project", id, "detail"] as const,
  tags: (projectId: string) => ["project", projectId, "tags"] as const,
  tasks: (projectId: string) => ["project", projectId, "tasks"] as const,
  taskList: (projectId: string, filters: TaskFilters) =>
    ["project", projectId, "tasks", "list", filters] as const,
  task: (projectId: string, taskId: string) =>
    ["project", projectId, "tasks", "one", taskId] as const,
  comments: (projectId: string, taskId: string) =>
    ["project", projectId, "comments", taskId] as const,
  attachments: (projectId: string, taskId: string) =>
    ["project", projectId, "attachments", taskId] as const,
};
