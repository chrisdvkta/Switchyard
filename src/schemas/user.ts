import z from "zod";

export const userIdSchema = z
  .object({
    id: z.uuid("Invalid user id"),
  })
  .strict();

export const userUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  avatarUrl: z.url().optional().nullable(),
});

export const userSearchSchema = z.object({
  q: z.string().trim().min(2),
  limit: z.coerce.number().int().min(1).max(20).default(10),
  offset: z.coerce.number().int().min(0).default(0),
});
export type UserSearchInput = z.infer<typeof userSearchSchema>;

export type UserIdInput = z.infer<typeof userIdSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
