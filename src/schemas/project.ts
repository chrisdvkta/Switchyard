import z from "zod";

export const projectSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required"),
    description: z.string().trim().optional(),
  })
  .strict();

export type ProjectInput = z.infer<typeof projectSchema>;
