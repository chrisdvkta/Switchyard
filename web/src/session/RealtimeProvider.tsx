import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  type ReactNode,
  use,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { useNavigate } from "react-router";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { getAccessToken } from "@/api/client";
import { keys } from "@/queries/keys";
import { refreshProject } from "@/queries/projects";
import { useCurrentUser } from "./SessionProvider";

const SocketContext = createContext<Socket | null>(null);

function createSocket(): Socket {
  const socket = io({
    autoConnect: false,
    auth: (send) => {
      getAccessToken().then(
        (token) => send({ token }),
        () => send({}),
      );
    },
  });
  // The server ends a connection when its token expires. Coming back with a new
  // token is not automatic, unlike after a network failure.
  socket.on("disconnect", (reason) => {
    if (reason === "io server disconnect") socket.connect();
  });
  return socket;
}

type EventPayload = {
  projectId: string;
  taskId?: string;
  userId?: string;
  assigneeId?: string | null;
};

/** One connection per signed-in tab. Events only say what to load again. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const { id: currentUserId } = useCurrentUser();
  const [socket] = useState(createSocket);

  useEffect(() => {
    const handleEvent = (event: string, payload: EventPayload) => {
      const { projectId, taskId } = payload;
      const isAboutMe = payload.userId === currentUserId;
      const isGone =
        event === "project:deleted" ||
        (event === "member:removed" && isAboutMe);

      if (isGone) {
        client.removeQueries({ queryKey: keys.project(projectId) });
        client.invalidateQueries({ queryKey: keys.projects });
        if (window.location.pathname.startsWith(`/projects/${projectId}`)) {
          navigate("/projects");
          toast.info("This project is no longer available to you");
        }
        return;
      }

      if (event === "member:added" && isAboutMe) {
        toast.info("You were added to a project", {
          action: {
            label: "Open",
            onClick: () => navigate(`/projects/${projectId}`),
          },
        });
      }
      if (
        event === "task:assigned" &&
        payload.assigneeId === currentUserId &&
        !new URLSearchParams(window.location.search).has("task")
      ) {
        toast.info("A task was assigned to you", {
          action: {
            label: "Open",
            onClick: () => navigate(`/projects/${projectId}?task=${taskId}`),
          },
        });
      }
      refreshProject(client, projectId);
    };

    socket.onAny(handleEvent);
    socket.connect();
    return () => {
      socket.offAny(handleEvent);
      socket.disconnect();
    };
  }, [client, currentUserId, navigate, socket]);

  return <SocketContext value={socket}>{children}</SocketContext>;
}

function useSocket(): Socket {
  const socket = use(SocketContext);
  if (!socket) throw new Error("useSocket needs a RealtimeProvider");
  return socket;
}

/** Follows a project while the page is open. Returns whether it is live. */
export function useProjectRoom(projectId: string): boolean {
  const client = useQueryClient();
  const socket = useSocket();
  const isConnected = useSyncExternalStore(
    (listener) => {
      socket.on("connect", listener).on("disconnect", listener);
      return () => {
        socket.off("connect", listener).off("disconnect", listener);
      };
    },
    () => socket.connected,
  );

  useEffect(() => {
    let hasJoinedBefore = false;
    const join = () => {
      socket.emit("project:join", projectId);
      // Events may have been missed while the connection was down.
      if (hasJoinedBefore) refreshProject(client, projectId);
      hasJoinedBefore = true;
    };
    if (socket.connected) join();
    socket.on("connect", join);
    return () => {
      socket.off("connect", join);
      socket.emit("project:leave", projectId);
    };
  }, [client, projectId, socket]);

  return isConnected;
}
