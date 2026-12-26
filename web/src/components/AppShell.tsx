import { ChevronsUpDownIcon, LogOutIcon, UserIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useMatch, useNavigate } from "react-router";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useProjects } from "@/queries/projects";
import { useCurrentUser, useSession } from "@/session/SessionProvider";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 sm:px-6">
        <Link
          to="/projects"
          aria-label="Switchyard, all projects"
          className="flex shrink-0"
        >
          <Logo className="max-sm:[&>span]:hidden" />
        </Link>
        <ProjectSwitcher />
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <AccountMenu />
        </div>
      </header>
      <main id="main" className="flex min-h-0 flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}

function ProjectSwitcher() {
  const match = useMatch("/projects/:projectId/*");
  const navigate = useNavigate();
  const { data: projects = [] } = useProjects();
  const current = projects.find(({ id }) => id === match?.params.projectId);
  if (!current) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" className="min-w-0 shrink" />}
      >
        <span className="truncate">{current.name}</span>
        <ChevronsUpDownIcon className="opacity-60" />
        <span className="sr-only">Switch project</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="max-h-96 min-w-56">
        {projects.map(({ id, name }) => (
          <DropdownMenuItem
            key={id}
            onClick={() => navigate(`/projects/${id}`)}
          >
            <span className="truncate">{name}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/projects")}>
          All projects
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AccountMenu() {
  const user = useCurrentUser();
  const { signOut } = useSession();
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon" aria-label="Account menu" />
        }
      >
        <UserAvatar user={user} className="size-7" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <div className="px-2 py-1.5">
          <p className="truncate font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/account")}>
          <UserIcon /> Account
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void signOut()}>
          <LogOutIcon /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
