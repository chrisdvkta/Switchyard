import type { FormEvent } from "react";
import { toast } from "sonner";
import { ApiError } from "@/api/client";
import { FormError, FormField } from "@/components/FormField";
import HoldButton from "@/components/reactbits/HoldButton";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDeleteAccount, useUpdateAccount } from "@/queries/users";
import { useCurrentUser, useSession } from "@/session/SessionProvider";

export default function AccountPage() {
  const user = useCurrentUser();
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6 sm:py-12">
      <title>Account | Switchyard</title>
      <div className="mb-8 flex items-center gap-4">
        <UserAvatar user={user} className="size-14 text-xl" />
        <div className="min-w-0">
          <h1 className="truncate text-3xl font-extrabold tracking-tight">
            {user.name}
          </h1>
          <p className="truncate text-muted-foreground">{user.email}</p>
        </div>
      </div>
      <ProfileForm />
      <DeleteAccount />
    </div>
  );
}

function ProfileForm() {
  const user = useCurrentUser();
  const updateAccount = useUpdateAccount(user.id);
  const { error } = updateAccount;
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateAccount.mutate(
      {
        name: String(form.get("name")),
        avatarUrl: String(form.get("avatarUrl")).trim() || null,
      },
      { onSuccess: () => toast.success("Profile saved") },
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {hasFieldErrors ? null : <FormError error={error} />}
      <FormField label="Name" error={fieldErrors.name}>
        {(props) => (
          <Input
            {...props}
            name="name"
            defaultValue={user.name}
            maxLength={80}
            className="bg-card"
          />
        )}
      </FormField>
      <FormField
        label="Avatar address (optional)"
        hint="A link to an image that starts with https://"
        error={fieldErrors.avatarUrl}
      >
        {(props) => (
          <Input
            {...props}
            name="avatarUrl"
            type="url"
            defaultValue={user.avatarUrl ?? ""}
            className="bg-card"
          />
        )}
      </FormField>
      <Button
        type="submit"
        className="justify-self-start"
        disabled={updateAccount.isPending}
      >
        Save profile
      </Button>
    </form>
  );
}

function DeleteAccount() {
  const user = useCurrentUser();
  const { endSession } = useSession();
  const deleteAccount = useDeleteAccount(user.id);
  return (
    <section className="mt-10 grid gap-3 border-t border-foreground/40 pt-4">
      <h2 className="text-xl font-bold">Delete account</h2>
      <p className="text-muted-foreground">
        Projects that only you use are deleted. In shared projects your tasks
        and comments stay, without your name. This cannot be undone.
      </p>
      <FormError error={deleteAccount.error} />
      <div>
        <HoldButton
          size="sm"
          radius={6}
          glow={false}
          backgroundColor="var(--card)"
          textColor="var(--destructive)"
          fillColor="oklch(0.505 0.19 28)"
          doneLabel="Deleting"
          disabled={deleteAccount.isPending}
          onHold={() =>
            deleteAccount.mutate(undefined, { onSuccess: endSession })
          }
        >
          Hold to delete your account
        </HoldButton>
      </div>
    </section>
  );
}
