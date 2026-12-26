import { afterAll, beforeAll, beforeEach } from "bun:test";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createApp } from "../../src/app";
import { prisma } from "../../src/lib/prisma";
import type { RateLimits } from "../../src/middlewares/rateLimit";

const unlimited: RateLimits = {
  globalPerMinute: 1_000_000,
  authPer15Minutes: 1_000_000,
};

export type ApiResponse = {
  status: number;
  // biome-ignore lint/suspicious/noExplicitAny: tests assert on the JSON shape
  body: any;
  headers: Headers;
};

export type TestUser = { id: string; email: string; token: string };

export const PASSWORD = "correct horse battery";

/** Starts the real app on a free port for one test file. */
export function useApi(rateLimits = unlimited) {
  const server: Server = createServer(createApp(rateLimits));
  let baseUrl = "";

  beforeAll(async () => {
    await new Promise<void>((resolve) => server.listen(0, resolve));
    baseUrl = `http://localhost:${(server.address() as AddressInfo).port}`;
  });
  beforeEach(async () => {
    await prisma.project.deleteMany();
    await prisma.user.deleteMany();
  });
  afterAll(() => {
    server.close();
  });

  async function request(
    method: string,
    path: string,
    options: {
      as?: TestUser;
      body?: unknown;
      headers?: Record<string, string>;
    } = {},
  ): Promise<ApiResponse> {
    const { as, body } = options;
    const isForm = body instanceof FormData;
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(as && { authorization: `Bearer ${as.token}` }),
        ...(body !== undefined &&
          !isForm && { "content-type": "application/json" }),
        ...options.headers,
      },
      body: isForm || body === undefined ? body : JSON.stringify(body),
    });
    const isJson = response.headers
      .get("content-type")
      ?.includes("application/json");
    return {
      status: response.status,
      body: isJson ? await response.json() : await response.text(),
      headers: response.headers,
    };
  }

  async function signUp(name: string): Promise<TestUser> {
    const email = `${name.toLowerCase()}@example.com`;
    const registered = await request("POST", "/api/auth/register", {
      body: { name, email, password: PASSWORD },
    });
    const session = await request("POST", "/api/auth/login", {
      body: { email, password: PASSWORD },
    });
    return {
      id: registered.body.user.id,
      email,
      token: session.body.accessToken,
    };
  }

  async function createProject(owner: TestUser, name = "Apollo") {
    const { body } = await request("POST", "/api/projects", {
      as: owner,
      body: { name },
    });
    return body.project.id as string;
  }

  async function createTask(
    user: TestUser,
    projectId: string,
    fields: Record<string, unknown> = {},
  ) {
    const { body } = await request("POST", `/api/projects/${projectId}/tasks`, {
      as: user,
      body: { title: "Task", ...fields },
    });
    return body.task.id as string;
  }

  /** A project with one person in every role, plus an outsider. */
  async function createTeam() {
    const [owner, admin, member, viewer, outsider] = await Promise.all(
      (["Owner", "Admin", "Member", "Viewer", "Outsider"] as const).map(signUp),
    );
    if (!owner || !admin || !member || !viewer || !outsider) {
      throw new Error("Could not create the test team");
    }
    const projectId = await createProject(owner);
    for (const [user, role] of [
      [admin, "ADMIN"],
      [member, "MEMBER"],
      [viewer, "VIEWER"],
    ] as const) {
      await request("POST", `/api/projects/${projectId}/members`, {
        as: owner,
        body: { userId: user.id, role },
      });
    }
    return { projectId, owner, admin, member, viewer, outsider };
  }

  return {
    request,
    signUp,
    createProject,
    createTask,
    createTeam,
    server,
    url: () => baseUrl,
  };
}

export type Team = Awaited<ReturnType<ReturnType<typeof useApi>["createTeam"]>>;
