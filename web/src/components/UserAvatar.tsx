import type { User } from "@/api/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

const initials = (name: string) => {
  const words = name.trim().split(/\s+/);
  const first = [...(words[0] ?? "")][0] ?? "?";
  const last = words.length > 1 ? ([...(words.at(-1) ?? "")][0] ?? "") : "";
  return (first + last).toUpperCase();
};

/** Decorative: the name is always written or announced next to it. */
export function UserAvatar({
  user,
  className,
}: {
  user: User | null;
  className?: string;
}) {
  return (
    <Avatar className={cn("size-6", className)} aria-hidden="true">
      {user?.avatarUrl ? <AvatarImage src={user.avatarUrl} alt="" /> : null}
      <AvatarFallback className="bg-foreground pt-px text-[0.65em] font-bold text-background">
        {user ? initials(user.name) : "–"}
      </AvatarFallback>
    </Avatar>
  );
}

export const displayName = (user: User | null) => user?.name ?? "Deleted user";
