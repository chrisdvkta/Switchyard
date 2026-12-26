import {
  type InfiniteData,
  keepPreviousData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { Status, Task, TaskInput, TaskPage } from "@/api/types";
import { keys } from "./keys";

/** Query parameters of GET /projects/:id/tasks. Empty values are left out. */
export type TaskFilters = {
  q?: string;
  status?: string;
  priority?: string;
  assigneeId?: string;
  tagId?: string;
  dueFrom?: string;
  dueTo?: string;
  sort: "createdAt" | "dueDate" | "priority";
  order: "asc" | "desc";
};

const PAGE_SIZE = "100";

export function useTasks(projectId: string, filters: TaskFilters) {
  const query = useInfiniteQuery({
    queryKey: keys.taskList(projectId, filters),
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ ...filters, limit: PAGE_SIZE });
      if (pageParam) params.set("cursor", pageParam);
      return api.get<TaskPage>(`/projects/${projectId}/tasks?${params}`);
    },
    initialPageParam: "",
    getNextPageParam: (page) => page.nextCursor,
    placeholderData: keepPreviousData,
  });
  const tasks = useMemo(
    () => query.data?.pages.flatMap((page) => page.tasks),
    [query.data],
  );
  return { ...query, tasks };
}

export function useTask(projectId: string, taskId: string) {
  return useQuery({
    queryKey: keys.task(projectId, taskId),
    queryFn: async () =>
      (await api.get<{ task: Task }>(`/projects/${projectId}/tasks/${taskId}`))
        .task,
  });
}

function refreshTasks(client: QueryClient, projectId: string) {
  return Promise.all([
    client.invalidateQueries({ queryKey: keys.tasks(projectId) }),
    client.invalidateQueries({ queryKey: keys.projects }),
  ]);
}

function patchCachedTask(
  client: QueryClient,
  projectId: string,
  taskId: string,
  changes: Partial<Task>,
) {
  const patch = (task: Task) =>
    task.id === taskId ? { ...task, ...changes } : task;

  client.setQueriesData<InfiniteData<TaskPage>>(
    { queryKey: [...keys.tasks(projectId), "list"] },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          tasks: page.tasks.map(patch),
        })),
      },
  );
  client.setQueryData<Task>(
    keys.task(projectId, taskId),
    (task) => task && patch(task),
  );
}

export function useCreateTask(projectId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      tagIds,
      ...input
    }: TaskInput & { tagIds: string[] }) => {
      const { task } = await api.post<{ task: Task }>(
        `/projects/${projectId}/tasks`,
        input,
      );
      await Promise.all(
        tagIds.map((tagId) => api.post(`/tasks/${task.id}/tags/${tagId}`)),
      );
      return task;
    },
    onSettled: () => refreshTasks(client, projectId),
  });
}

/**
 * Shows the change at once and takes it back if the server refuses.
 * `path` selects the focused routes /status and /assign.
 */
function useOptimisticTaskMutation<TInput extends { taskId: string }>(
  projectId: string,
  path: string,
  toBody: (input: TInput) => Partial<Task>,
  toCacheChanges: (input: TInput) => Partial<Task> = toBody,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: TInput) =>
      api.patch<{ task: Task }>(
        `/projects/${projectId}/tasks/${input.taskId}${path}`,
        toBody(input),
      ),
    onMutate: async (input) => {
      const queryKey = keys.tasks(projectId);
      await client.cancelQueries({ queryKey });
      const previous = client.getQueriesData({ queryKey });
      patchCachedTask(client, projectId, input.taskId, toCacheChanges(input));
      return previous;
    },
    onError: (error, _input, previous) => {
      for (const [key, data] of previous ?? []) client.setQueryData(key, data);
      toast.error(error.message);
    },
    onSettled: () => refreshTasks(client, projectId),
  });
}

export const useUpdateTask = (projectId: string) =>
  useOptimisticTaskMutation(
    projectId,
    "",
    ({ changes }: { taskId: string; changes: Partial<TaskInput> }) => changes,
  );

export const useSetTaskStatus = (projectId: string) =>
  useOptimisticTaskMutation(
    projectId,
    "/status",
    ({ status }: { taskId: string; status: Status }) => ({ status }),
  );

export const useAssignTask = (projectId: string) =>
  useOptimisticTaskMutation(
    projectId,
    "/assign",
    ({ assignee }: { taskId: string; assignee: Task["assignee"] }) => ({
      assigneeId: assignee?.id ?? null,
    }),
    ({ assignee }) => ({ assignee, assigneeId: assignee?.id ?? null }),
  );

export function useDeleteTask(projectId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (taskId: string) =>
      api.delete(`/projects/${projectId}/tasks/${taskId}`),
    onSuccess: () => refreshTasks(client, projectId),
  });
}

export function useToggleTaskTag(projectId: string, taskId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ tagId, attach }: { tagId: string; attach: boolean }) => {
      const path = `/tasks/${taskId}/tags/${tagId}`;
      return attach ? api.post<void>(path) : api.delete(path);
    },
    onError: (error) => toast.error(error.message),
    onSettled: () => refreshTasks(client, projectId),
  });
}
