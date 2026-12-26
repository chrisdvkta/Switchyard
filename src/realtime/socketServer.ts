import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import z from "zod";
import { AppError } from "../errors";
import { accessService } from "../services/accessService";
import { verifyAccessToken } from "../utils/tokens";
import {
  projectRoom,
  type RealtimeServer,
  setRealtimeServer,
  userRoom,
} from "./publisher";

const handshakeSchema = z.object({ token: z.string() });
const projectIdSchema = z.uuid();

export function createSocketServer(httpServer: HttpServer): RealtimeServer {
  const io: RealtimeServer = new Server(httpServer);

  io.use((socket, next) => {
    const handshake = handshakeSchema.safeParse(socket.handshake.auth);
    const session = handshake.success
      ? verifyAccessToken(handshake.data.token)
      : null;
    if (!session) {
      next(new Error("unauthorized"));
      return;
    }
    socket.data = session;
    next();
  });

  io.on("connection", (socket) => {
    const { userId, expiresAt } = socket.data;
    socket.join(userRoom(userId));

    // A connection must not outlive its token. The client reconnects with a new one.
    const expiry = setTimeout(
      () => socket.disconnect(true),
      expiresAt.getTime() - Date.now(),
    );
    socket.on("disconnect", () => clearTimeout(expiry));

    socket.on("project:join", async (projectId, acknowledge) => {
      const respond =
        typeof acknowledge === "function" ? acknowledge : () => {};
      try {
        const id = projectIdSchema.parse(projectId);
        await accessService.requireProject(id, userId);
        await socket.join(projectRoom(id));
        respond({ ok: true });
      } catch (error) {
        if (!(error instanceof AppError || error instanceof z.ZodError)) {
          console.error(error);
        }
        respond({ ok: false, message: "Cannot join this project" });
      }
    });

    socket.on("project:leave", (projectId) => {
      socket.leave(projectRoom(String(projectId)));
    });
  });

  setRealtimeServer(io);
  return io;
}
