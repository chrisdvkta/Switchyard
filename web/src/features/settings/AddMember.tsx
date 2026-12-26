import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import type { AssignableRole, Project, User } from "@/api/types";
import { FormField } from "@/components/FormField";
import { OptionSelect } from "@/components/OptionSelect";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { roleOptions } from "@/lib/domain";
import { can, useAddMember } from "@/queries/projects";
import { useUserSearch } from "@/queries/users";

export function AddMember({ project }: { project: Project }) {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<AssignableRole>("MEMBER");
  const query = useDeferredValue(search.trim());
  const { data: found, isFetching, error } = useUserSearch(query);
  const addMember = useAddMember(project.id);

  const allowedRoles = can(project, "member:manage-admins")
    ? roleOptions
    : roleOptions.filter(({ value }) => value !== "ADMIN");
  const memberIds = new Set(project.members.map(({ userId }) => userId));

  const handleAdd = (user: User) =>
    addMember.mutate(
      { userId: user.id, role },
      {
        onSuccess: () => {
          setSearch("");
          toast.success(`${user.name} was added`);
        },
        onError: (failure) => toast.error(failure.message),
      },
    );

  return (
    <div className="grid gap-3">
      <div className="flex items-end gap-2">
        <FormField label="Add a person" className="flex-1">
          {(props) => (
            <Input
              {...props}
              type="search"
              placeholder="Name, or full email address"
              autoComplete="off"
              className="bg-card"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          )}
        </FormField>
        <OptionSelect
          aria-label="Role for the new member"
          value={role}
          options={allowedRoles}
          onChange={setRole}
          className="w-28 bg-card"
        />
      </div>
      {error ? (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      ) : null}
      <div aria-live="polite">
        {found && query.length >= 2 ? (
          found.length > 0 ? (
            <ul className="divide-y rounded-lg border bg-card">
              {found.map((user) => (
                <li key={user.id} className="flex items-center gap-3 px-3 py-2">
                  <UserAvatar user={user} className="size-7" />
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {user.name}
                  </span>
                  {memberIds.has(user.id) ? (
                    <span className="text-sm text-muted-foreground">
                      Already a member
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={addMember.isPending}
                      onClick={() => handleAdd(user)}
                    >
                      Add<span className="sr-only"> {user.name}</span>
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          ) : isFetching ? null : (
            <p className="text-sm text-muted-foreground">
              Nobody found. People need an account before you can add them.
            </p>
          )
        ) : null}
      </div>
    </div>
  );
}
