import type { Role } from "../../prisma/generated/enums";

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

const memberPermissions: Permission[] = [
  "task:write",
  "tag:write",
  "comment:write",
  "attachment:write",
];

const adminPermissions: Permission[] = [
  ...memberPermissions,
  "member:manage",
  "task:delete",
  "tag:delete",
  "comment:moderate",
  "attachment:moderate",
];

const ownerPermissions: Permission[] = [
  ...adminPermissions,
  "project:update",
  "project:delete",
  "member:manage-admins",
];

/** The single source of truth for what each project role may do. */
export const rolePermissions: Record<Role, readonly Permission[]> = {
  VIEWER: [],
  MEMBER: memberPermissions,
  ADMIN: adminPermissions,
  OWNER: ownerPermissions,
};

export function can(role: Role, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}
