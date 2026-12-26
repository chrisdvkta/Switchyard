export const statuses = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"] as const;
export type Status = (typeof statuses)[number];

export const priorities = ["URGENT", "HIGH", "MEDIUM", "LOW"] as const;
export type Priority = (typeof priorities)[number];

export const assignableRoles = ["ADMIN", "MEMBER", "VIEWER"] as const;
export type AssignableRole = (typeof assignableRoles)[number];
export type Role = "OWNER" | AssignableRole;

export type Permission =
  | "project:update"
  | "project:delete"
  | "member:manage"
  | "member:manage-admins"
  | "task:write"
  | "task:delete"
  | "tag:write"
  | "tag:delete"
  | "comment:write"
  | "comment:moderate"
  | "attachment:write"
  | "attachment:moderate";

export type User = { id: string; name: string; avatarUrl: string | null };
export type Profile = User & { createdAt: string };
export type Account = Profile & { email: string };

export type ProjectSummary = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  ownerId: string;
  role: Role;
  memberCount: number;
  taskCounts: Record<Status, number>;
};

export type Member = {
  userId: string;
  role: Role;
  user: User & { email: string };
};

export type Project = Omit<ProjectSummary, "memberCount" | "taskCounts"> & {
  permissions: Permission[];
  members: Member[];
};

export type Tag = {
  id: string;
  name: string;
  color: string;
  projectId: string;
};

export type Task = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: Status;
  priority: Priority;
  dueDate: string | null;
  createdAt: string;
  assigneeId: string | null;
  assignee: User | null;
  createdBy: User | null;
  tags: Tag[];
  commentCount: number;
  attachmentCount: number;
};

export type TaskInput = Pick<Task, "title"> &
  Partial<
    Pick<Task, "description" | "status" | "priority" | "dueDate" | "assigneeId">
  >;

export type TaskPage = { tasks: Task[]; nextCursor: string | null };

export type Comment = {
  id: string;
  content: string;
  taskId: string;
  authorId: string | null;
  author: User | null;
  createdAt: string;
  updatedAt: string;
};

export type Attachment = {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  url: string;
  taskId: string;
  uploaderId: string | null;
  uploader: User | null;
  createdAt: string;
};
