import z from "zod";

export const projectParamsSchema = z.object({
  projectId: z.uuid("Invalid project id"),
});

export const memberParamsSchema = projectParamsSchema.extend({
  userId: z.uuid("Invalid user id"),
});

const nameSchema = z.string().trim().min(1, "Name is required").max(80);
const descriptionSchema = z.string().trim().max(500);

export const projectCreateSchema = z.strictObject({
  name: nameSchema,
  description: descriptionSchema.optional(),
});

export const projectUpdateSchema = z
  .strictObject({
    name: nameSchema.optional(),
    description: descriptionSchema.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

/** OWNER is missing on purpose: a project has exactly one, its creator. */
export const assignableRoleSchema = z.enum(["ADMIN", "MEMBER", "VIEWER"]);

export const memberAddSchema = z.strictObject({
  userId: z.uuid("Invalid user id"),
  role: assignableRoleSchema,
});

export const memberUpdateSchema = z.strictObject({
  role: assignableRoleSchema,
});

export type ProjectParams = z.infer<typeof projectParamsSchema>;
export type MemberParams = z.infer<typeof memberParamsSchema>;
export type ProjectCreateInput = z.infer<typeof projectCreateSchema>;
export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type AssignableRole = z.infer<typeof assignableRoleSchema>;
export type MemberAddInput = z.infer<typeof memberAddSchema>;
export type MemberUpdateInput = z.infer<typeof memberUpdateSchema>;
