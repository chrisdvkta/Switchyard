import z from "zod";

const environment = process.env.NODE_ENV ?? "development";
const minSecretLength = environment === "production" ? 32 : 1;

const serverSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().min(0).default(3000),
  DATABASE_URL: z.string().min(1),

  JWT_SECRET_ACCESS_TOKEN: z.string().min(minSecretLength),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(12),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),

  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  RATE_LIMIT_GLOBAL_PER_MINUTE: z.coerce.number().int().positive().default(600),
  RATE_LIMIT_AUTH_PER_15_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .default(20),
});

// Supabase settings are only checked when Supabase is in use.
const storageSchema = z.discriminatedUnion("STORAGE_DRIVER", [
  z.object({
    STORAGE_DRIVER: z.literal("local"),
    LOCAL_STORAGE_DIR: z.string().default("uploads"),
  }),
  z.object({
    STORAGE_DRIVER: z.literal("supabase"),
    SUPABASE_URL: z.url(),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
    SUPABASE_BUCKET: z.string().min(1),
  }),
]);

const parsed = z
  .intersection(serverSchema, storageSchema)
  .safeParse({ STORAGE_DRIVER: "local", ...process.env });

if (!parsed.success) {
  // Names and reasons only: values may be secrets.
  throw new Error(
    `Invalid environment configuration:\n${z.prettifyError(parsed.error)}`,
  );
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
