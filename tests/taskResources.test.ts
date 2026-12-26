import { describe, expect, test } from "bun:test";
import { readdir } from "node:fs/promises";
import { type TestUser, useApi } from "./support/api";

const api = useApi();

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

async function setUp() {
  const team = await api.createTeam();
  const taskId = await api.createTask(team.member, team.projectId);
  return { ...team, taskId };
}

describe("comments", () => {
  test("follow the project roles", async () => {
    const { taskId, owner, admin, member, viewer, outsider } = await setUp();
    const path = `/api/tasks/${taskId}/comments`;
    const add = (as: TestUser, content = "Hi") =>
      api.request("POST", path, { as, body: { content } });

    const { status, body } = await add(member, "First");
    expect(status).toBe(201);
    expect(body.comment.author.name).toBe("Member");
    await add(owner, "Second");
    expect((await add(viewer)).status).toBe(403);
    expect((await add(outsider)).status).toBe(404);
    expect((await add(member, "   ")).status).toBe(422);

    const listed = await api.request("GET", path, { as: viewer });
    expect(
      listed.body.comments.map((c: { content: string }) => c.content),
    ).toEqual(["First", "Second"]);

    const one = `${path}/${body.comment.id}`;
    const edit = (as: TestUser) =>
      api.request("PATCH", one, { as, body: { content: "Edited" } });
    expect((await edit(owner)).status).toBe(403);
    expect((await edit(member)).body.comment.content).toBe("Edited");
    expect((await api.request("DELETE", one, { as: admin })).status).toBe(204);
  });

  test("a member cannot delete someone else's comment", async () => {
    const { taskId, owner, member } = await setUp();
    const path = `/api/tasks/${taskId}/comments`;
    const { body } = await api.request("POST", path, {
      as: owner,
      body: { content: "Mine" },
    });
    const { status } = await api.request(
      "DELETE",
      `${path}/${body.comment.id}`,
      { as: member },
    );
    expect(status).toBe(403);
  });
});

describe("attachments", () => {
  const upload = (
    as: TestUser,
    taskId: string,
    content: Buffer,
    name = "a.png",
  ) => {
    const form = new FormData();
    form.append("file", new Blob([content], { type: "image/png" }), name);
    return api.request("POST", `/api/tasks/${taskId}/attachments`, {
      as,
      body: form,
    });
  };

  // Regression: a strict schema rejected the route's own parameters, so no
  // upload ever succeeded.
  test("can be uploaded, listed and downloaded by members only", async () => {
    const { taskId, member, viewer, outsider } = await setUp();
    const { status, body } = await upload(member, taskId, PNG, "Übersicht.png");
    expect(status).toBe(201);
    expect(body.attachment).toMatchObject({
      fileName: "Übersicht.png",
      mimeType: "image/png",
      size: PNG.length,
    });
    expect(body.attachment).not.toHaveProperty("storagePath");

    const listed = await api.request(
      "GET",
      `/api/tasks/${taskId}/attachments`,
      {
        as: viewer,
      },
    );
    expect(listed.body.attachments).toHaveLength(1);

    const { url } = body.attachment;
    const downloaded = await api.request("GET", url, { as: viewer });
    expect(downloaded.status).toBe(200);
    expect(downloaded.headers.get("content-type")).toBe("image/png");
    expect((await api.request("GET", url)).status).toBe(401);
    expect((await api.request("GET", url, { as: outsider })).status).toBe(404);
  });

  test("viewers and outsiders cannot upload", async () => {
    const { taskId, viewer, outsider } = await setUp();
    expect((await upload(viewer, taskId, PNG)).status).toBe(403);
    expect((await upload(outsider, taskId, PNG)).status).toBe(404);
  });

  test("the content decides the type, not the label", async () => {
    const { taskId, member } = await setUp();
    const html = Buffer.from("<script>alert(1)</script>");
    const { status, body } = await upload(member, taskId, html);
    expect(status).toBe(415);
    expect(body.error.code).toBe("UNSUPPORTED_MEDIA_TYPE");
  });

  test("oversized and missing files are client errors", async () => {
    const { taskId, member } = await setUp();
    const big = Buffer.concat([PNG, Buffer.alloc(20 * 1024 * 1024)]);
    expect((await upload(member, taskId, big)).status).toBe(413);
    const empty = await api.request(
      "POST",
      `/api/tasks/${taskId}/attachments`,
      {
        as: member,
        body: {},
      },
    );
    expect(empty.status).toBe(422);
  });

  test("deleting is for the uploader and admins, and removes the file", async () => {
    const { projectId, taskId, owner, admin, member } = await setUp();
    const files = async () =>
      (
        await readdir(`${process.env.LOCAL_STORAGE_DIR}/tasks/${taskId}`).catch(
          () => [],
        )
      ).length;
    const remove = (as: TestUser, id: string) =>
      api.request("DELETE", `/api/tasks/${taskId}/attachments/${id}`, { as });

    const byOwner = (await upload(owner, taskId, PNG)).body.attachment.id;
    expect((await remove(member, byOwner)).status).toBe(403);
    expect((await remove(admin, byOwner)).status).toBe(204);
    expect(await files()).toBe(0);

    await upload(member, taskId, PNG);
    expect(await files()).toBe(1);
    await api.request("DELETE", `/api/projects/${projectId}/tasks/${taskId}`, {
      as: owner,
    });
    expect(await files()).toBe(0);
  });
});

describe("tags", () => {
  test("are created by members, deleted by admins, and unique by name", async () => {
    const { projectId, taskId, owner, member, viewer } = await setUp();
    const path = `/api/projects/${projectId}/tags`;
    const create = (as: TestUser, name = "bug", color = "#c8102e") =>
      api.request("POST", path, { as, body: { name, color } });

    const { status, body } = await create(member);
    expect(status).toBe(201);
    expect((await create(member)).status).toBe(409);
    expect((await create(member, "x", "red")).status).toBe(422);
    expect((await create(viewer, "other")).status).toBe(403);

    const attach = () =>
      api.request("POST", `/api/tasks/${taskId}/tags/${body.tag.id}`, {
        as: member,
      });
    expect((await attach()).status).toBe(204);
    expect((await attach()).status).toBe(204);

    const taskTags = async () =>
      (
        await api.request("GET", `/api/projects/${projectId}/tasks/${taskId}`, {
          as: member,
        })
      ).body.task.tags;
    expect(await taskTags()).toEqual([body.tag]);

    const tagPath = `${path}/${body.tag.id}`;
    expect((await api.request("DELETE", tagPath, { as: member })).status).toBe(
      403,
    );
    expect((await api.request("DELETE", tagPath, { as: owner })).status).toBe(
      204,
    );
    expect(await taskTags()).toEqual([]);
  });

  test("cannot be attached across projects", async () => {
    const { taskId, member } = await setUp();
    const otherProject = await api.createProject(member, "Other");
    const { body } = await api.request(
      "POST",
      `/api/projects/${otherProject}/tags`,
      { as: member, body: { name: "bug", color: "#c8102e" } },
    );
    const { status } = await api.request(
      "POST",
      `/api/tasks/${taskId}/tags/${body.tag.id}`,
      { as: member },
    );
    expect(status).toBe(404);
  });
});
