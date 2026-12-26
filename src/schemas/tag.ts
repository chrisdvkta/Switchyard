import z from "zod";
import { projectParamsSchema } from "./project";
import { taskIdParamsSchema } from "./task";

const tagIdSchema = z.uuid("Invalid tag id");

export const tagParamsSchema = projectParamsSchema.extend({
  tagId: tagIdSchema,
});
export const taskTagParamsSchema = taskIdParamsSchema.extend({
  tagId: tagIdSchema,
});

export const tagCreateSchema = z.strictObject({
  name: z.string().trim().min(1, "Name is required").max(30),
  color: z
    .string()
    .regex(/^#[0-9a-f]{6}$/i, "Use a hex color such as #2F6FDE")
    .toUpperCase(),
});

export type TagParams = z.infer<typeof tagParamsSchema>;
export type TaskTagParams = z.infer<typeof taskTagParamsSchema>;
export type TagCreateInput = z.infer<typeof tagCreateSchema>;
