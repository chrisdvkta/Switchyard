import { UserMinusIcon } from "lucide-react";
import { toast } from "sonner";
import type { AssignableRole, Member, Project } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { OptionSelect } from "@/components/OptionSelect";
import { ProfileCard } from "@/components/ProfileCard";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { roleLabels, roleOptions } from "@/lib/domain";
import { can, useRemoveMember, useUpdateMemberRole } from "@/queries/projects";
import { useCurrentUser } from "@/session/SessionProvider";
import { AddMember } from "./AddMember";
import { SettingsSection } from "./SettingsSection";

export function MemberSection({ project }: { project: Project }) {
  return (
    <SettingsSection title="Members">
      {can(project, "member:manage") ? <AddMember project={project} /> : null}
      <ul className="divide-y rounded-lg border bg-card">
        {project.members.map((member) => (
          <MemberRow key={member.userId} project={project} member={member} />
        ))}
      </ul>
    </SettingsSection>
  );
}

function MemberRow({ project, member }: { project: Project; member: Member }) {
  const currentUser = useCurrentUser();
  const updateRole = useUpdateMemberRole(project.id);
  const removeMember = useRemoveMember(project.id);

  const canManageAdmins = can(project, "member:manage-admins");
  const isOwner = member.role === "OWNER";
  const canChangeRole = canManageAdmins && !isOwner;
  const canRemove =
    !isOwner &&
    member.userId !== currentUser.id &&
    can(project, "member:manage") &&
    (member.role !== "ADMIN" || canManageAdmins);
  const showError = (error: Error) => toast.error(error.message);

  return (
    <li className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
      <UserAvatar user={member.user} className="size-8" />
      <div className="min-w-0 flex-1">
        <ProfileCard user={member.user} />
        {member.userId === currentUser.id ? (
          <span className="text-muted-foreground"> (you)</span>
        ) : null}
        <p className="truncate text-sm text-muted-foreground">
          {member.user.email}
        </p>
      </div>
      {canChangeRole ? (
        <OptionSelect
          aria-label={`Role of ${member.user.name}`}
          value={member.role as AssignableRole}
          options={roleOptions}
          disabled={updateRole.isPending}
          onChange={(role) =>
            updateRole.mutate(
              { userId: member.userId, role },
              { onError: showError },
            )
          }
          className="w-28"
        />
      ) : (
        <span className="px-2 text-sm">{roleLabels[member.role]}</span>
      )}
      {canRemove ? (
        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${member.user.name}`}
            >
              <UserMinusIcon />
            </Button>
          }
          title={`Remove ${member.user.name}?`}
          actionLabel="Remove member"
          onConfirm={() =>
            removeMember.mutate(member.userId, { onError: showError })
          }
        >
          They lose access at once. Tasks assigned to them become unassigned.
        </ConfirmDialog>
      ) : null}
    </li>
  );
}
