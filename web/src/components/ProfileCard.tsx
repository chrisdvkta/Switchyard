import { useState } from "react";
import type { User } from "@/api/types";
import { displayName, UserAvatar } from "@/components/UserAvatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDay } from "@/lib/format";
import { useProfile } from "@/queries/users";

/** A person's name that opens their public profile. */
export function ProfileCard({ user }: { user: User | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const { data: profile, error } = useProfile(user?.id ?? "", isOpen);

  if (!user) return <span className="font-semibold">{displayName(null)}</span>;
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger className="max-w-full truncate rounded-sm font-semibold underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
        {user.name}
      </PopoverTrigger>
      <PopoverContent className="w-64" align="start">
        <div className="flex items-center gap-3">
          <UserAvatar user={profile ?? user} className="size-12 text-lg" />
          <div className="min-w-0">
            <p className="truncate font-bold">{profile?.name ?? user.name}</p>
            {profile ? (
              <p className="text-sm text-muted-foreground">
                Joined {formatDay(profile.createdAt)}
              </p>
            ) : error ? (
              <p className="text-sm text-destructive">{error.message}</p>
            ) : (
              <Skeleton className="mt-1 h-4 w-28" />
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
