import { afterAll, beforeEach, expect, test } from "bun:test";
import { createSupabaseStorage } from "../src/lib/storage/supabaseStorage";

/** Speaks just enough of the Supabase Storage HTTP API for one bucket. */
const objects = new Map<string, { content: ArrayBuffer; mimeType: string }>();
const OBJECT_PATH = "/storage/v1/object/files";

const server = Bun.serve({
  port: 0,
  async fetch(request) {
    if (request.headers.get("authorization") !== "Bearer test-key") {
      return Response.json({ message: "Unauthorized" }, { status: 401 });
    }
    const { pathname } = new URL(request.url);
    const path = pathname.slice(OBJECT_PATH.length + 1);

    if (request.method === "POST") {
      objects.set(path, {
        content: await request.arrayBuffer(),
        mimeType: request.headers.get("content-type") ?? "",
      });
      return Response.json({ Id: "1", Key: `files/${path}` });
    }
    if (request.method === "DELETE") {
      const { prefixes } = (await request.json()) as { prefixes: string[] };
      for (const prefix of prefixes) objects.delete(prefix);
      return Response.json([]);
    }
    const object = objects.get(path);
    return object
      ? new Response(object.content)
      : Response.json({ message: "Object not found" }, { status: 404 });
  },
});

const createStorage = (serviceRoleKey = "test-key") =>
  createSupabaseStorage({
    url: server.url.origin,
    serviceRoleKey,
    bucket: "files",
  });

beforeEach(() => objects.clear());
afterAll(() => server.stop(true));

test("saves, reads and removes a file in the bucket", async () => {
  const storage = createStorage();
  await storage.save("tasks/1/a", Buffer.from("hello"), "application/pdf");
  expect(objects.get("tasks/1/a")?.mimeType).toBe("application/pdf");
  expect((await storage.read("tasks/1/a")).toString()).toBe("hello");

  await storage.remove(["tasks/1/a"]);
  expect(objects.size).toBe(0);
  await expect(storage.read("tasks/1/a")).rejects.toThrow();
});

test("reports a refused upload instead of ignoring it", async () => {
  const upload = createStorage("wrong-key").save(
    "tasks/1/a",
    Buffer.from("hello"),
    "application/pdf",
  );
  await expect(upload).rejects.toThrow();
  expect(objects.size).toBe(0);
});
