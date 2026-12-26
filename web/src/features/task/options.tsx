import { type Project, priorities, statuses, type User } from "@/api/types";
import { SignalLamps } from "@/components/SignalLamps";
import { StatusGlyph } from "@/components/StatusGlyph";
import { UserAvatar } from "@/components/UserAvatar";
import { priorityLabels, statusLabels } from "@/lib/domain";

export const UNASSIGNED = "none";

export const statusOptions = statuses.map((status) => ({
  value: status,
  label: statusLabels[status],
  icon: <StatusGlyph status={status} />,
}));

export const priorityOptions = priorities.map((priority) => ({
  value: priority,
  label: priorityLabels[priority],
  icon: <SignalLamps priority={priority} decorative className="h-5" />,
}));

export const assigneeOptions = (project: Project) => [
  { value: UNASSIGNED, label: "Unassigned" },
  ...project.members.map(({ user }) => ({
    value: user.id,
    label: user.name,
    icon: <UserAvatar user={user} className="size-5" />,
  })),
];

export const findMember = (project: Project, userId: string): User | null =>
  project.members.find((member) => member.userId === userId)?.user ?? null;
