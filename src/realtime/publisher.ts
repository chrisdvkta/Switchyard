import type { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ProjectEvents,
  ServerToClientEvents,
} from "./events";

type SocketData = { userId: string; expiresAt: Date };

export type RealtimeServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export const projectRoom = (projectId: string) => `project:${projectId}`;
export const userRoom = (userId: string) => `user:${userId}`;

let server: RealtimeServer | undefined;

export function setRealtimeServer(io: RealtimeServer | undefined) {
  server = io;
}

/**
 * What the services know about real-time. Without a socket server (scripts,
 * tests) publishing does nothing.
 */
export const realtime = {
  publish<Event extends keyof ProjectEvents>(
    event: Event,
    payload: ProjectEvents[Event],
  ) {
    const rooms = [projectRoom(payload.projectId)];
    // A person who was just added or removed is not in the project room.
    if (event.startsWith("member:") && "userId" in payload) {
      rooms.push(userRoom(payload.userId));
    }
    const args = [payload] as Parameters<ServerToClientEvents[Event]>;
    server?.to(rooms).emit(event, ...args);
  },

  /** Stops a former member from receiving further project events. */
  removeFromProject(projectId: string, userId: string) {
    server?.in(userRoom(userId)).socketsLeave(projectRoom(projectId));
  },

  disconnectUser(userId: string) {
    server?.in(userRoom(userId)).disconnectSockets(true);
  },
};
