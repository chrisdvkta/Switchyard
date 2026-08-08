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

export type ProjectUpdateInput = z.infer<typeof projectUpdateSchema>;
export type ProjectInput = z.infer<typeof projectSchema>;
