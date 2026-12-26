import z from "zod";

export const userParamsSchema = z.object({
  userId: z.uuid("Invalid user id"),
});

export const userUpdateSchema = z
  .strictObject({
    name: z.string().trim().min(1, "Name is required").max(80).optional(),
    avatarUrl: z
      .url({ protocol: /^https$/, error: "Use an https:// address" })
      .max(500)
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

export const userSearchSchema = z.object({
  q: z.string().trim().min(2, "Type at least 2 characters").max(100),
  limit: z.coerce.number().int().min(1).max(20).default(10),
  offset: z.coerce.number().int().min(0).default(0),
});

export type UserParams = z.infer<typeof userParamsSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
export type UserSearchQuery = z.infer<typeof userSearchSchema>;
