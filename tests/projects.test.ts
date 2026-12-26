import { describe, expect, test } from "bun:test";
import { prisma } from "../src/lib/prisma";
import { useApi } from "./support/api";

const api = useApi();

describe("projects", () => {
  test("list shows role, members and task counts of own projects only", async () => {
    const { projectId, owner, member, outsider } = await api.createTeam();
    await api.createTask(owner, projectId);
    await api.createTask(owner, projectId, { status: "DONE" });

    const mine = await api.request("GET", "/api/projects", { as: member });
    expect(mine.body.projects).toEqual([
      expect.objectContaining({
        id: projectId,
        role: "MEMBER",
        memberCount: 4,
        taskCounts: { TODO: 1, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 1 },
      }),
    ]);
    const others = await api.request("GET", "/api/projects", { as: outsider });
    expect(others.body.projects).toEqual([]);
  });

  test("details list members without private fields", async () => {
    const { projectId, viewer } = await api.createTeam();
    const { status, body } = await api.request(
      "GET",
      `/api/projects/${projectId}`,
      { as: viewer },
    );
    expect(status).toBe(200);
    expect(body.project.members).toHaveLength(4);
    expect(body.project.members[0].role).toBe("OWNER");
    expect(body.project.permissions).toEqual([]);
    expect(JSON.stringify(body)).not.toContain("passwordHash");
  });

  test("are invisible to outsiders", async () => {
    const { projectId, outsider } = await api.createTeam();
    for (const [method, body] of [
      ["GET"],
      ["PATCH", { name: "Mine now" }],
      ["DELETE"],
    ] as const) {
      const { status } = await api.request(
        method,
        `/api/projects/${projectId}`,
        { as: outsider, body },
      );
      expect(status).toBe(404);
    }
  });

  test("only the owner can rename or delete", async () => {
    const { projectId, owner, admin, member } = await api.createTeam();
    const path = `/api/projects/${projectId}`;
    for (const as of [admin, member]) {
      expect(
        (await api.request("PATCH", path, { as, body: { name: "X" } })).status,
      ).toBe(403);
      expect((await api.request("DELETE", path, { as })).status).toBe(403);
    }
    const renamed = await api.request("PATCH", path, {
      as: owner,
      body: { name: "Gemini", description: null },
    });
    expect(renamed.body.project.name).toBe("Gemini");
  });

  // Regression: foreign keys without delete rules made this a 500.
  test("deleting removes everything inside", async () => {
    const { projectId, owner } = await api.createTeam();
    const taskId = await api.createTask(owner, projectId);
    await api.request("POST", `/api/tasks/${taskId}/comments`, {
      as: owner,
      body: { content: "Hello" },
    });
    const tag = await api.request("POST", `/api/projects/${projectId}/tags`, {
      as: owner,
      body: { name: "bug", color: "#C8102E" },
    });
    await api.request("POST", `/api/tasks/${taskId}/tags/${tag.body.tag.id}`, {
      as: owner,
    });

    const { status } = await api.request(
      "DELETE",
      `/api/projects/${projectId}`,
      { as: owner },
    );
    expect(status).toBe(204);
    expect(await prisma.task.count()).toBe(0);
    expect(await prisma.comment.count()).toBe(0);
    expect(await prisma.tag.count()).toBe(0);
  });
});

describe("members", () => {
  test("admins manage members but cannot touch admins or the owner", async () => {
    const { projectId, owner, admin, member, outsider } =
      await api.createTeam();
    const members = `/api/projects/${projectId}/members`;
    const add = (role: string) =>
      api.request("POST", members, {
        as: admin,
        body: { userId: outsider.id, role },
      });

    expect((await add("ADMIN")).status).toBe(403);
    expect((await add("OWNER")).status).toBe(422);
    expect((await add("VIEWER")).status).toBe(201);
    expect((await add("VIEWER")).status).toBe(409);

    const remove = (userId: string) =>
      api.request("DELETE", `${members}/${userId}`, { as: admin });
    expect((await remove(owner.id)).status).toBe(403);
    expect((await remove(member.id)).status).toBe(204);

    const promote = await api.request("PATCH", `${members}/${outsider.id}`, {
      as: admin,
      body: { role: "ADMIN" },
    });
    expect(promote.status).toBe(403);

    // A second admin, added by the owner, is out of reach for the first one.
    await api.request("PATCH", `${members}/${outsider.id}`, {
      as: owner,
      body: { role: "ADMIN" },
    });
    expect((await remove(outsider.id)).status).toBe(403);
  });

  test("members and viewers cannot manage anyone", async () => {
    const { projectId, member, viewer, outsider } = await api.createTeam();
    const members = `/api/projects/${projectId}/members`;
    for (const as of [member, viewer]) {
      const added = await api.request("POST", members, {
        as,
        body: { userId: outsider.id, role: "MEMBER" },
      });
      expect(added.status).toBe(403);
    }
    const removed = await api.request("DELETE", `${members}/${viewer.id}`, {
      as: member,
    });
    expect(removed.status).toBe(403);
  });

  test("the owner's role is fixed, and the owner cannot leave", async () => {
    const { projectId, owner } = await api.createTeam();
    const path = `/api/projects/${projectId}/members/${owner.id}`;
    const demoted = await api.request("PATCH", path, {
      as: owner,
      body: { role: "MEMBER" },
    });
    expect(demoted.status).toBe(403);
    expect((await api.request("DELETE", path, { as: owner })).status).toBe(403);
  });

  test("anyone else can leave, which frees their tasks", async () => {
    const { projectId, owner, member } = await api.createTeam();
    const taskId = await api.createTask(owner, projectId, {
      assigneeId: member.id,
    });
    const left = await api.request(
      "DELETE",
      `/api/projects/${projectId}/members/${member.id}`,
      { as: member },
    );
    expect(left.status).toBe(204);

    const path = `/api/projects/${projectId}/tasks/${taskId}`;
    expect((await api.request("GET", path, { as: member })).status).toBe(404);
    const { body } = await api.request("GET", path, { as: owner });
    expect(body.task.assigneeId).toBeNull();
  });
});
