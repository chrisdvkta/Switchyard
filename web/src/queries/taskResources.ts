import {
  type QueryKey,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { Attachment, Comment } from "@/api/types";
import { keys } from "./keys";

/** Refreshes one list, and the counters on the task cards. */
function useResourceMutation<TInput>(
  projectId: string,
  queryKey: QueryKey,
  mutationFn: (input: TInput) => Promise<unknown>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onError: (error) => toast.error(error.message),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey }),
        client.invalidateQueries({ queryKey: keys.tasks(projectId) }),
      ]),
  });
}

export function useComments(projectId: string, taskId: string) {
  const path = `/tasks/${taskId}/comments`;
  const queryKey = keys.comments(projectId, taskId);
  return {
    list: useQuery({
      queryKey,
      queryFn: async () =>
        (await api.get<{ comments: Comment[] }>(path)).comments,
    }),
    add: useResourceMutation(projectId, queryKey, (content: string) =>
      api.post(path, { content }),
    ),
    edit: useResourceMutation(
      projectId,
      queryKey,
      ({ id, content }: { id: string; content: string }) =>
        api.patch(`${path}/${id}`, { content }),
    ),
    remove: useResourceMutation(projectId, queryKey, (id: string) =>
      api.delete(`${path}/${id}`),
    ),
  };
}

export function useAttachments(projectId: string, taskId: string) {
  const path = `/tasks/${taskId}/attachments`;
  const queryKey = keys.attachments(projectId, taskId);
  return {
    list: useQuery({
      queryKey,
      queryFn: async () =>
        (await api.get<{ attachments: Attachment[] }>(path)).attachments,
    }),
    upload: useResourceMutation(projectId, queryKey, (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return api.post(path, form);
    }),
    remove: useResourceMutation(projectId, queryKey, (id: string) =>
      api.delete(`${path}/${id}`),
    ),
  };
}
