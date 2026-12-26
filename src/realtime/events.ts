/** Events sent to every client in a project room. Clients refetch what changed. */
export type ProjectEvents = {
  "project:updated": { projectId: string };
  "project:deleted": { projectId: string };
  "member:added": { projectId: string; userId: string };
  "member:updated": { projectId: string; userId: string };
  "member:removed": { projectId: string; userId: string };
  "task:created": { projectId: string; taskId: string };
  "task:updated": { projectId: string; taskId: string };
  "task:assigned": {
    projectId: string;
    taskId: string;
    assigneeId: string | null;
  };
  "task:deleted": { projectId: string; taskId: string };
  "comment:added": { projectId: string; taskId: string; commentId: string };
  "comment:updated": { projectId: string; taskId: string; commentId: string };
  "comment:deleted": { projectId: string; taskId: string; commentId: string };
  "attachment:added": { projectId: string; taskId: string };
  "attachment:deleted": { projectId: string; taskId: string };
  "tag:created": { projectId: string; tagId: string };
  "tag:deleted": { projectId: string; tagId: string };
};

export type ServerToClientEvents = {
  [Event in keyof ProjectEvents]: (payload: ProjectEvents[Event]) => void;
};

export type JoinResult = { ok: true } | { ok: false; message: string };

export type ClientToServerEvents = {
  "project:join": (
    projectId: string,
    acknowledge?: (result: JoinResult) => void,
  ) => void;
  "project:leave": (projectId: string) => void;
};
