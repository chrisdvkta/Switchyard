import z from "zod";

export const projectSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    description: z.string().trim().optional(),
  })
  .strict();

export const projectUpdateSchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    description: z.string().trim().optional().nullable(),
  })
  .strict();

export const projectIdSchema = z
  .object({
    id: z.uuid("Invalid project id"),
  })
  .strict();

export const projectIdParamSchema = z
  .object({
    projectId: z.uuid("Invalid project id"),
  })
  .strict();

export const projectMemberRoleSchema = z.enum(["ADMIN", "MEMBER"]);

export const updateProjectMemberRoleSchema = z
  .object({
    role: projectMemberRoleSchema,
  })
  .strict();

export const addProjectMemberSchema = z
  .object({
    userId: z.uuid("Invalid user id"),
    role: projectMemberRoleSchema,
  })
  .strict();

export const deleteProjectMemberSchema = z
  .object({
    id: z.uuid("Invalid project id"),
    userId: z.uuid("Invalid user id"),
  })
  .strict();

export type DeleteProjectMemberInput = z.infer<
  typeof deleteProjectMemberSchema
>;
export type AddProjectMemberInput = z.infer<typeof addProjectMemberSchema>;
export type ProjectMemberRoleInput = z.infer<typeof projectMemberRoleSchema>;
export type UpdateProjectMemberRoleInput = z.infer<
  typeof updateProjectMemberRoleSchema
>;

export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
