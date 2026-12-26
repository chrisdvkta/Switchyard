import { env } from "../../config/env";
import { createLocalStorage } from "./localStorage";
import type { FileStorage } from "./types";

async function createStorage(): Promise<FileStorage> {
  if (env.STORAGE_DRIVER === "local") {
    return createLocalStorage(env.LOCAL_STORAGE_DIR);
  }
  const { createSupabaseStorage } = await import("./supabaseStorage");
  return createSupabaseStorage({
    url: env.SUPABASE_URL,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
    bucket: env.SUPABASE_BUCKET,
  });
}

export const storage = await createStorage();

/**
 * Deletes files whose database rows are already gone. A failure only leaves an
 * unreachable file behind, so it is logged instead of failing the request.
 */
export async function removeStoredFiles(paths: string[]) {
  if (paths.length === 0) return;
  try {
    await storage.remove(paths);
  } catch (error) {
    console.error(`Could not remove ${paths.length} stored file(s)`, error);
  }
}
