import { describe, expect, test } from "bun:test";
import { prisma } from "../src/lib/prisma";
import { useApi } from "./support/api";

const api = useApi();

describe("profiles", () => {
  test("need a signed-in user", async () => {
    const ada = await api.signUp("Ada");
    expect((await api.request("GET", `/api/users/${ada.id}`)).status).toBe(401);
    expect((await api.request("GET", "/api/users/search?q=ada")).status).toBe(
      401,
    );
  });

  // Regression: this returned the whole row, including the password hash.
  test("show only public fields to others", async () => {
    const [ada, bob] = [await api.signUp("Ada"), await api.signUp("Bob")];
    const { status, body } = await api.request("GET", `/api/users/${ada.id}`, {
      as: bob,
    });
    expect(status).toBe(200);
    expect(Object.keys(body.user).sort()).toEqual([
      "avatarUrl",
      "createdAt",
      "id",
      "name",
    ]);
  });

  test("can be changed by their owner only", async () => {
    const [ada, bob] = [await api.signUp("Ada"), await api.signUp("Bob")];
    const update = (as: typeof ada, body: object) =>
      api.request("PATCH", `/api/users/${ada.id}`, { as, body });

    expect((await update(bob, { name: "Hacked" })).status).toBe(403);
    const { status, body } = await update(ada, { name: "Ada L." });
    expect(status).toBe(200);
    expect(body.user.name).toBe("Ada L.");
    expect(body.user).not.toHaveProperty("passwordHash");

    expect(
      (await update(ada, { avatarUrl: "javascript:alert(1)" })).status,
    ).toBe(422);
    expect((await update(ada, { passwordHash: "x" })).status).toBe(422);
  });

  test("search never exposes emails or matches part of one", async () => {
    const [ada, bob] = [await api.signUp("Ada"), await api.signUp("Bob")];
    const search = async (q: string) =>
      (
        await api.request(
          "GET",
          `/api/users/search?q=${encodeURIComponent(q)}`,
          {
            as: bob,
          },
        )
      ).body.users;

    expect(await search("example.com")).toEqual([]);
    for (const q of ["ad", "ADA@example.com"]) {
      expect(await search(q)).toEqual([
        { id: ada.id, name: "Ada", avatarUrl: null },
      ]);
    }
  });
});

describe("deleting an account", () => {
  test("is refused for someone else", async () => {
    const [ada, bob] = [await api.signUp("Ada"), await api.signUp("Bob")];
    const { status } = await api.request("DELETE", `/api/users/${ada.id}`, {
      as: bob,
    });
    expect(status).toBe(403);
  });

  test("is refused while the user owns a shared project", async () => {
    const team = await api.createTeam();
    const { status, body } = await api.request(
      "DELETE",
      `/api/users/${team.owner.id}`,
      { as: team.owner },
    );
    expect(status).toBe(409);
    expect(body.error.details.projects).toHaveLength(1);
  });

  test("keeps the team's work and removes private projects", async () => {
    const { projectId, owner, member } = await api.createTeam();
    const privateProject = await api.createProject(member, "Private");
    const taskId = await api.createTask(member, projectId, {
      assigneeId: member.id,
    });
    await api.request("POST", `/api/tasks/${taskId}/comments`, {
      as: member,
      body: { content: "Done by Friday" },
    });

    const deletion = await api.request("DELETE", `/api/users/${member.id}`, {
      as: member,
    });
    expect(deletion.status).toBe(204);

    const { body } = await api.request(
      "GET",
      `/api/projects/${projectId}/tasks/${taskId}`,
      { as: owner },
    );
    expect(body.task).toMatchObject({
      createdBy: null,
      assignee: null,
      commentCount: 1,
    });
    expect(await prisma.project.count({ where: { id: privateProject } })).toBe(
      0,
    );
    expect(
      (await api.request("GET", "/api/auth/me", { as: member })).status,
    ).toBe(401);
  });
});
