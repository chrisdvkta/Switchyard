import {
  assignableRoles,
  type Priority,
  type Role,
  type Status,
  type Task,
} from "@/api/types";

export const statusLabels: Record<Status, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  IN_REVIEW: "In review",
  DONE: "Done",
};

export const priorityLabels: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const priorityColors: Record<Priority, string> = {
  LOW: "var(--priority-low)",
  MEDIUM: "var(--priority-medium)",
  HIGH: "var(--priority-high)",
  URGENT: "var(--priority-urgent)",
};

export const roleLabels: Record<Role, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  MEMBER: "Member",
  VIEWER: "Viewer",
};

export const roleDescriptions: Record<Role, string> = {
  OWNER: "Full control",
  ADMIN: "Manages members, tasks and tags",
  MEMBER: "Creates and edits tasks",
  VIEWER: "Can look, not touch",
};

export const roleOptions = assignableRoles.map((role) => ({
  value: role,
  label: roleLabels[role],
  description: roleDescriptions[role],
}));

export const tagColors = [
  "#C8102E",
  "#D9730D",
  "#B08900",
  "#2E7D4F",
  "#0F7C8A",
  "#2456C8",
  "#7A3FB5",
  "#B0307A",
  "#5B6660",
];

export const isOverdue = (task: Pick<Task, "dueDate" | "status">) =>
  task.dueDate !== null &&
  task.status !== "DONE" &&
  new Date(task.dueDate) < new Date();
