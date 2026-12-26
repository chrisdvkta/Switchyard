import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  JoinResult,
  ServerToClientEvents,
} from "../src/realtime/events";
import type { RealtimeServer } from "../src/realtime/publisher";
import { createSocketServer } from "../src/realtime/socketServer";
import { type TestUser, useApi } from "./support/api";

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

const api = useApi();
const clients: Client[] = [];
let realtimeServer: RealtimeServer;

beforeAll(() => {
  realtimeServer = createSocketServer(api.server);
});
afterEach(() => {
  for (const client of clients.splice(0)) client.disconnect();
});
afterAll(async () => {
  await realtimeServer.close();
});

function connect(token: string): Promise<Client> {
  const client: Client = io(api.url(), { auth: { token }, forceNew: true });
  clients.push(client);
  return new Promise((resolve, reject) => {
    client.on("connect", () => resolve(client));
    client.on("connect_error", reject);
  });
}

const join = (client: Client, projectId: string) =>
  new Promise<JoinResult>((resolve) => {
    client.emit("project:join", projectId, resolve);
  });

function record(client: Client) {
  const events: string[] = [];
  client.onAny((event: string) => events.push(event));
  return events;
}

const settle = () => Bun.sleep(80);

test("a connection needs a valid token", async () => {
  await expect(connect("garbage")).rejects.toThrow("unauthorized");
});

test("only members can join a project room", async () => {
  const { projectId, owner, viewer, outsider } = await api.createTeam();
  expect(await join(await connect(viewer.token), projectId)).toEqual({
    ok: true,
  });
  const outside = await connect(outsider.token);
  expect((await join(outside, projectId)).ok).toBe(false);
  expect((await join(outside, "not-an-id")).ok).toBe(false);

  const events = record(outside);
  await api.createTask(owner, projectId);
  await settle();
  expect(events).toEqual([]);
});

test("members receive the events of their project", async () => {
  const { projectId, owner, member, viewer } = await api.createTeam();
  const client = await connect(viewer.token);
  await join(client, projectId);
  const events = record(client);

  const taskId = await api.createTask(owner, projectId);
  const path = `/api/projects/${projectId}/tasks/${taskId}`;
  await api.request("PATCH", `${path}/assign`, {
    as: owner,
    body: { assigneeId: member.id },
  });
  await api.request("POST", `/api/tasks/${taskId}/comments`, {
    as: member,
    body: { content: "On it" },
  });
  await api.request("DELETE", path, { as: owner });
  await settle();

  expect(events).toEqual([
    "task:created",
    "task:updated",
    "task:assigned",
    "comment:added",
    "task:deleted",
  ]);
});

test("a removed member is told once and then hears nothing more", async () => {
  const { projectId, owner, member } = await api.createTeam();
  const client = await connect(member.token);
  await join(client, projectId);
  const events = record(client);

  await api.request(
    "DELETE",
    `/api/projects/${projectId}/members/${member.id}`,
    { as: owner },
  );
  await api.createTask(owner, projectId);
  await settle();
  expect(events).toEqual(["member:removed"]);
});

test("someone who is added hears about it without joining first", async () => {
  const owner: TestUser = await api.signUp("Owner");
  const guest = await api.signUp("Guest");
  const projectId = await api.createProject(owner);
  const events = record(await connect(guest.token));
  await api.request("POST", `/api/projects/${projectId}/members`, {
    as: owner,
    body: { userId: guest.id, role: "MEMBER" },
  });
  await settle();
  expect(events).toEqual(["member:added"]);
});
