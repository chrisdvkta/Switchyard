import { describe, expect, test } from "bun:test";
import { type TestUser, useApi } from "./support/api";

const api = useApi();

type ListedTask = { id: string; title: string };

async function list(as: TestUser, projectId: string, query = "") {
  const { body } = await api.request(
    "GET",
    `/api/projects/${projectId}/tasks?${query}`,
    { as },
  );
  return body as { tasks: ListedTask[]; nextCursor: string | null };
}

describe("task permissions", () => {
  test("members can create and edit, viewers can only read", async () => {
    const { projectId, member, viewer } = await api.createTeam();
    const taskId = await api.createTask(member, projectId);
    const path = `/api/projects/${projectId}/tasks/${taskId}`;
    const edit = (as: TestUser) =>
      api.request("PATCH", path, { as, body: { title: "Changed" } });

    const edited = await edit(member);
    expect(edited.status).toBe(200);
    expect(edited.body.task.title).toBe("Changed");

    expect((await api.request("GET", path, { as: viewer })).status).toBe(200);
    expect((await edit(viewer)).status).toBe(403);
    const created = await api.request(
      "POST",
      `/api/projects/${projectId}/tasks`,
      { as: viewer, body: { title: "No" } },
    );
    expect(created.status).toBe(403);
  });

  test("only admins and the owner can delete", async () => {
    const { projectId, admin, member } = await api.createTeam();
    const taskId = await api.createTask(member, projectId);
    await api.request("POST", `/api/tasks/${taskId}/comments`, {
      as: member,
      body: { content: "Not blocking the delete" },
    });
    const path = `/api/projects/${projectId}/tasks/${taskId}`;
    expect((await api.request("DELETE", path, { as: member })).status).toBe(
      403,
    );
    expect((await api.request("DELETE", path, { as: admin })).status).toBe(204);
  });

  test("a task cannot be reached from outside or through another project", async () => {
    const { projectId, owner, outsider } = await api.createTeam();
    const taskId = await api.createTask(owner, projectId);
    const ownProject = await api.createProject(outsider);

    for (const id of [projectId, ownProject]) {
      const path = `/api/projects/${id}/tasks/${taskId}`;
      for (const [method, body] of [
        ["GET"],
        ["PATCH", { title: "Hacked" }],
        ["DELETE"],
      ] as const) {
        const { status } = await api.request(method, path, {
          as: outsider,
          body,
        });
        expect(status).toBe(404);
      }
    }
  });
});

describe("task fields", () => {
  test("only the sent fields change, and optional ones can be cleared", async () => {
    const { projectId, owner, member } = await api.createTeam();
    const taskId = await api.createTask(owner, projectId, {
      status: "IN_REVIEW",
      priority: "URGENT",
      description: "Text",
      dueDate: "2030-01-01T00:00:00Z",
      assigneeId: member.id,
    });
    const path = `/api/projects/${projectId}/tasks/${taskId}`;

    const renamed = await api.request("PATCH", path, {
      as: owner,
      body: { title: "New" },
    });
    expect(renamed.body.task).toMatchObject({
      status: "IN_REVIEW",
      priority: "URGENT",
      dueDate: "2030-01-01T00:00:00.000Z",
    });

    const cleared = await api.request("PATCH", path, {
      as: owner,
      body: { description: null, dueDate: null, assigneeId: null },
    });
    expect(cleared.body.task).toMatchObject({
      description: null,
      dueDate: null,
      assignee: null,
    });
  });

  test("the assignee must be a project member", async () => {
    const { projectId, owner, member, outsider } = await api.createTeam();
    const taskId = await api.createTask(owner, projectId);
    const assign = (assigneeId: string | null) =>
      api.request(
        "PATCH",
        `/api/projects/${projectId}/tasks/${taskId}/assign`,
        {
          as: owner,
          body: { assigneeId },
        },
      );
    expect((await assign(outsider.id)).status).toBe(422);
    expect((await assign(member.id)).body.task.assignee.name).toBe("Member");
    expect((await assign(null)).body.task.assignee).toBeNull();
  });

  test("the status route accepts nothing but a status", async () => {
    const { projectId, member } = await api.createTeam();
    const taskId = await api.createTask(member, projectId);
    const setStatus = (body: object) =>
      api.request(
        "PATCH",
        `/api/projects/${projectId}/tasks/${taskId}/status`,
        {
          as: member,
          body,
        },
      );
    expect((await setStatus({ status: "DONE" })).body.task.status).toBe("DONE");
    expect((await setStatus({ status: "LATER" })).status).toBe(422);
    expect((await setStatus({ status: "DONE", title: "x" })).status).toBe(422);
  });
});

describe("task list", () => {
  test("filters combine", async () => {
    const { projectId, owner, member } = await api.createTeam();
    const add = (title: string, fields: object) =>
      api.createTask(owner, projectId, { title, ...fields });
    const tagged = await add("tagged", {
      status: "DONE",
      dueDate: "2030-01-10T00:00:00Z",
    });
    await add("assigned", { status: "IN_PROGRESS", assigneeId: member.id });
    await add("late", { priority: "URGENT", dueDate: "2030-03-01T00:00:00Z" });
    const tag = await api.request("POST", `/api/projects/${projectId}/tags`, {
      as: owner,
      body: { name: "bug", color: "#c8102e" },
    });
    const tagId = tag.body.tag.id;
    await api.request("POST", `/api/tasks/${tagged}/tags/${tagId}`, {
      as: owner,
    });

    const titles = async (query: string) =>
      (await list(owner, projectId, query)).tasks
        .map(({ title }) => title)
        .sort();

    expect(await titles("status=DONE,IN_PROGRESS")).toEqual([
      "assigned",
      "tagged",
    ]);
    expect(await titles(`assigneeId=${member.id}`)).toEqual(["assigned"]);
    expect(await titles("assigneeId=none")).toEqual(["late", "tagged"]);
    expect(await titles(`tagId=${tagId}`)).toEqual(["tagged"]);
    expect(await titles("priority=URGENT")).toEqual(["late"]);
    expect(await titles("q=LAT")).toEqual(["late"]);
    expect(
      await titles("dueFrom=2030-01-01T00:00:00Z&dueTo=2030-01-31T00:00:00Z"),
    ).toEqual(["tagged"]);
    expect(await titles("status=DONE&priority=URGENT")).toEqual([]);
  });

  test("every sort order pages through all tasks exactly once", async () => {
    const { projectId, owner } = await api.createTeam();
    const priorities = ["LOW", "URGENT", "MEDIUM", "HIGH", "URGENT"];
    const dueDates = [
      "2030-01-02T00:00:00Z",
      null,
      "2030-01-01T00:00:00Z",
      null,
      "2030-01-02T00:00:00Z",
    ];
    for (const [i, priority] of priorities.entries()) {
      await api.createTask(owner, projectId, {
        title: `T${i}`,
        priority,
        dueDate: dueDates[i],
      });
    }

    for (const sort of ["createdAt", "dueDate", "priority"]) {
      for (const order of ["asc", "desc"]) {
        const query = `sort=${sort}&order=${order}`;
        const all = await list(owner, projectId, query);
        expect(all.tasks).toHaveLength(5);
        expect(all.nextCursor).toBeNull();

        const paged: ListedTask[] = [];
        let cursor: string | null = "";
        while (cursor !== null) {
          const page = await list(
            owner,
            projectId,
            `${query}&limit=2${cursor && `&cursor=${cursor}`}`,
          );
          paged.push(...page.tasks);
          cursor = page.nextCursor;
        }
        expect(paged.map(({ id }) => id)).toEqual(
          all.tasks.map(({ id }) => id),
        );
      }
    }

    const byUrgency = await list(owner, projectId, "sort=priority&order=desc");
    expect(byUrgency.tasks.at(-1)?.title).toBe("T0");
    const byDueDate = await list(owner, projectId, "sort=dueDate&order=desc");
    expect(
      byDueDate.tasks
        .slice(-2)
        .map(({ title }) => title)
        .sort(),
    ).toEqual(["T1", "T3"]);
  });

  test("a page boundary survives deleting its last task", async () => {
    const { projectId, owner } = await api.createTeam();
    for (const title of ["a", "b", "c"]) {
      await api.createTask(owner, projectId, { title });
    }
    const first = await list(owner, projectId, "order=asc&limit=2");
    await api.request(
      "DELETE",
      `/api/projects/${projectId}/tasks/${first.tasks[1]?.id}`,
      { as: owner },
    );
    const second = await list(
      owner,
      projectId,
      `order=asc&limit=2&cursor=${first.nextCursor}`,
    );
    expect(second.tasks.map(({ title }) => title)).toEqual(["c"]);
  });

  test("a broken or mismatched cursor is a 422", async () => {
    const { projectId, owner } = await api.createTeam();
    await api.createTask(owner, projectId);
    await api.createTask(owner, projectId);
    const { nextCursor } = await list(owner, projectId, "limit=1");
    for (const query of [
      "cursor=garbage",
      `sort=priority&cursor=${nextCursor}`,
    ]) {
      const { status } = await api.request(
        "GET",
        `/api/projects/${projectId}/tasks?${query}`,
        { as: owner },
      );
      expect(status).toBe(422);
    }
  });
});
