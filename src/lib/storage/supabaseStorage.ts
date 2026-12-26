import { createClient } from "@supabase/supabase-js";
import type { FileStorage } from "./types";

type SupabaseConfig = { url: string; serviceRoleKey: string; bucket: string };

/** The bucket should be private: members download through the API. */
export function createSupabaseStorage(config: SupabaseConfig): FileStorage {
  const bucket = createClient(config.url, config.serviceRoleKey).storage.from(
    config.bucket,
  );

  return {
    async save(path, content, mimeType) {
      const { error } = await bucket.upload(path, content, {
        contentType: mimeType,
        upsert: false,
      });
      if (error) throw error;
    },
    async read(path) {
      const { data, error } = await bucket.download(path);
      if (error) throw error;
      return Buffer.from(await data.arrayBuffer());
    },
    async remove(paths) {
      const { error } = await bucket.remove(paths);
      if (error) throw error;
    },
  };
}
