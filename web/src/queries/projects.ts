import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "@/api/client";
import type {
  AssignableRole,
  Permission,
  Project,
  ProjectSummary,
  Tag,
} from "@/api/types";
import { keys } from "./keys";

export function useProjects() {
  return useQuery({
    queryKey: keys.projects,
    queryFn: async () =>
      (await api.get<{ projects: ProjectSummary[] }>("/projects")).projects,
  });
}

export function useProject(projectId: string) {
  return useQuery({
    queryKey: keys.projectDetail(projectId),
    queryFn: async () =>
      (await api.get<{ project: Project }>(`/projects/${projectId}`)).project,
  });
}

export const can = (project: Project, permission: Permission) =>
  project.permissions.includes(permission);

export function useTags(projectId: string) {
  return useQuery({
    queryKey: keys.tags(projectId),
    queryFn: async () =>
      (await api.get<{ tags: Tag[] }>(`/projects/${projectId}/tags`)).tags,
  });
}

export function refreshProject(client: QueryClient, projectId: string) {
  return Promise.all([
    client.invalidateQueries({ queryKey: keys.projects }),
    client.invalidateQueries({ queryKey: keys.project(projectId) }),
  ]);
}

/** A mutation on one project that refreshes the project when it is done. */
function useProjectMutation<TInput, TResult>(
  projectId: string,
  mutationFn: (input: TInput) => Promise<TResult>,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => refreshProject(client, projectId),
  });
}

type ProjectInput = { name: string; description?: string | null };

export function useCreateProject() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: ProjectInput) =>
      (await api.post<{ project: { id: string } }>("/projects", input)).project,
    onSuccess: () => client.invalidateQueries({ queryKey: keys.projects }),
  });
}

export const useUpdateProject = (projectId: string) =>
  useProjectMutation(projectId, (input: ProjectInput) =>
    api.patch(`/projects/${projectId}`, input),
  );

export function useDeleteProject(projectId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => api.delete(`/projects/${projectId}`),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.projects }),
  });
}

export const useAddMember = (projectId: string) =>
  useProjectMutation(
    projectId,
    (input: { userId: string; role: AssignableRole }) =>
      api.post(`/projects/${projectId}/members`, input),
  );

export const useUpdateMemberRole = (projectId: string) =>
  useProjectMutation(
    projectId,
    ({ userId, role }: { userId: string; role: AssignableRole }) =>
      api.patch(`/projects/${projectId}/members/${userId}`, { role }),
  );

export const useRemoveMember = (projectId: string) =>
  useProjectMutation(projectId, (userId: string) =>
    api.delete(`/projects/${projectId}/members/${userId}`),
  );

/** Separate from useRemoveMember: afterwards the project is out of reach. */
export function useLeaveProject(projectId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) =>
      api.delete(`/projects/${projectId}/members/${userId}`),
    onSuccess: () => client.invalidateQueries({ queryKey: keys.projects }),
  });
}

export const useCreateTag = (projectId: string) =>
  useProjectMutation(
    projectId,
    async (input: { name: string; color: string }) =>
      (await api.post<{ tag: Tag }>(`/projects/${projectId}/tags`, input)).tag,
  );

export const useDeleteTag = (projectId: string) =>
  useProjectMutation(projectId, (tagId: string) =>
    api.delete(`/projects/${projectId}/tags/${tagId}`),
  );
