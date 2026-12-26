// Runs before any test file is loaded. It replaces every setting from .env, so
// the tests can never reach a real database or a real storage bucket.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const databaseUrl =
  process.env.TEST_DATABASE_URL ??
  "postgresql://postgres:postgres@localhost:5436/tasks_test";

if (!new URL(databaseUrl).pathname.endsWith("_test")) {
  throw new Error("The test database name must end in _test: tests empty it.");
}

Object.assign(process.env, {
  NODE_ENV: "test",
  DATABASE_URL: databaseUrl,
  JWT_SECRET_ACCESS_TOKEN: "test-secret-that-is-long-enough-to-be-valid",
  BCRYPT_ROUNDS: "4",
  STORAGE_DRIVER: "local",
  LOCAL_STORAGE_DIR: mkdtempSync(join(tmpdir(), "switchyard-uploads-")),
});

const migration = Bun.spawnSync(["bunx", "prisma", "migrate", "deploy"], {
  env: process.env,
});
if (!migration.success) {
  throw new Error(`Could not migrate the test database:\n${migration.stderr}`);
}
