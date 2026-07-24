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

export type UserIdInput = z.infer<typeof userIdSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
