import { PlusIcon, UsersIcon } from "lucide-react";
import { Link } from "react-router";
import type { ProjectSummary } from "@/api/types";
import { Occupancy } from "@/components/Occupancy";
import { ErrorMessage, StateMessage } from "@/components/StateMessage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { roleLabels } from "@/lib/domain";
import { useProjects } from "@/queries/projects";
import { CreateProjectDialog } from "./CreateProjectDialog";

export function ProjectsPage() {
  const { data: projects, error, refetch } = useProjects();

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <title>Projects | Switchyard</title>
      <div className="mb-6 flex items-end justify-between gap-4">
        <h1 className="text-4xl font-extrabold tracking-tight">Projects</h1>
        {projects?.length ? <NewProjectButton /> : null}
      </div>
      <ProjectList
        projects={projects}
        error={error}
        onRetry={() => void refetch()}
      />
    </div>
  );
}

function NewProjectButton() {
  return (
    <CreateProjectDialog
      trigger={
        <Button>
          <PlusIcon /> New project
        </Button>
      }
    />
  );
}

function ProjectList({
  projects,
  error,
  onRetry,
}: {
  projects: ProjectSummary[] | undefined;
  error: Error | null;
  onRetry: () => void;
}) {
  if (!projects) {
    if (error) return <ErrorMessage error={error} onRetry={onRetry} />;
    return (
      <div className="grid gap-2" aria-busy="true">
        {[1, 2, 3].map((row) => (
          <Skeleton key={row} className="h-28 rounded-lg" />
        ))}
      </div>
    );
  }
  if (projects.length === 0) {
    return (
      <StateMessage title="No projects yet" action={<NewProjectButton />}>
        Start one for yourself or a team. Projects that others add you to show
        up here as well.
      </StateMessage>
    );
  }
  return (
    <ul className="grid gap-2">
      {projects.map((project, i) => (
        <li
          key={project.id}
          className="rise-in"
          style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}
        >
          <ProjectRow project={project} />
        </li>
      ))}
    </ul>
  );
}

function ProjectRow({ project }: { project: ProjectSummary }) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="grid items-center gap-x-8 gap-y-5 rounded-lg bg-board px-5 py-5 text-board-text transition-[background-color] outline-none hover:bg-board-raised focus-visible:ring-3 focus-visible:ring-ring md:grid-cols-[1fr_22rem]"
    >
      <div className="min-w-0">
        <h2 className="truncate text-xl font-bold">{project.name}</h2>
        {project.description ? (
          <p className="mt-0.5 line-clamp-1 text-board-muted">
            {project.description}
          </p>
        ) : null}
        <p className="mt-2 flex items-center gap-1.5 text-sm text-board-muted">
          {roleLabels[project.role]}
          <span
            aria-hidden="true"
            className="mx-1 h-3 w-px bg-board-muted/50"
          />
          <UsersIcon className="size-3.5" aria-hidden="true" />
          {project.memberCount === 1
            ? "Only you"
            : `${project.memberCount} members`}
        </p>
      </div>
      <Occupancy counts={project.taskCounts} />
    </Link>
  );
}
