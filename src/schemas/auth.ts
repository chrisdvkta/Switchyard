import z from "zod";

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Name a required"),
    email: z.email("invalid email"),
    password: z.string().trim().min(8, "password must be atleast 8 characters"),
  })
  .strict();

export const loginSchema = z
  .object({
    email: z.email("Invalid email"),
    password: z.string().min(1, "password is invalid"),
  })
  .strict();

export const refreshSchema = z
  .object({
    refreshToken: z.string().min(1, "Refresh token is required"),
  })
  .strict();

export const accessSchema = z.object({
  accessToken: z.string().min(1, "Access token is required"),
});

export type AccessInput = z.infer<typeof accessSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshInput = z.infer<typeof refreshSchema>;
