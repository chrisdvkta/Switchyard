import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/api/client";
import type { Account, Profile, User } from "@/api/types";
import { keys } from "./keys";

export function useProfile(userId: string, enabled: boolean) {
  return useQuery({
    queryKey: keys.user(userId),
    queryFn: async () =>
      (await api.get<{ user: Profile }>(`/users/${userId}`)).user,
    enabled,
  });
}

export function useUserSearch(q: string) {
  return useQuery({
    queryKey: keys.userSearch(q),
    queryFn: async () =>
      (
        await api.get<{ users: User[] }>(
          `/users/search?q=${encodeURIComponent(q)}`,
        )
      ).users,
    enabled: q.length >= 2,
  });
}

export function useUpdateAccount(userId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: { name: string; avatarUrl: string | null }) =>
      (await api.patch<{ user: Account }>(`/users/${userId}`, input)).user,
    onSuccess: (user) => {
      client.setQueryData(keys.me, user);
      return client.invalidateQueries({ queryKey: ["project"] });
    },
  });
}

export function useDeleteAccount(userId: string) {
  return useMutation({ mutationFn: () => api.delete(`/users/${userId}`) });
}
