import {
  Columns3Icon,
  ListIcon,
  PlusIcon,
  SettingsIcon,
  TrainFrontIcon,
} from "lucide-react";
import { lazy, Suspense, useState } from "react";
import { useParams } from "react-router";
import type { Project, Status } from "@/api/types";
import { ButtonLink } from "@/components/ButtonLink";
import { ErrorMessage, StateMessage } from "@/components/StateMessage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BoardView } from "@/features/board/BoardView";
import { ListView } from "@/features/list/ListView";
import { CreateTaskDialog } from "@/features/task/CreateTaskDialog";
import { TaskSheet } from "@/features/task/TaskSheet";
import { cn } from "@/lib/utils";
import { can, useProject } from "@/queries/projects";
import { useTasks } from "@/queries/tasks";
import { useProjectRoom } from "@/session/RealtimeProvider";
import { FilterBar } from "./FilterBar";
import { useProjectView, type View } from "./useProjectView";

const YardView = lazy(() => import("@/features/yard/YardView"));

const viewTabs = [
  { value: "board", label: "Board", icon: Columns3Icon },
  { value: "list", label: "List", icon: ListIcon },
  { value: "yard", label: "Yard", icon: TrainFrontIcon },
] as const;

export default function ProjectPage() {
  const { projectId = "" } = useParams();
  const { data: project, error, refetch } = useProject(projectId);

  if (!project) {
    return error ? (
      <div className="mx-auto w-full max-w-xl p-6 pt-16">
        <ErrorMessage error={error} onRetry={() => void refetch()} />
      </div>
    ) : (
      <ProjectSkeleton />
    );
  }
  // The key resets local state when switching between projects.
  return <ProjectWorkspace key={project.id} project={project} />;
}

function ProjectWorkspace({ project }: { project: Project }) {
  const isLive = useProjectRoom(project.id);
  const projectView = useProjectView();
  const { view, filters, activeFilterCount, openTaskId } = projectView;
  const taskQuery = useTasks(project.id, filters);
  const { tasks } = taskQuery;

  const [newTaskStatus, setNewTaskStatus] = useState<Status | null>(null);
  const canEdit = can(project, "task:write");

  const renderTasks = () => {
    if (!tasks) {
      return taskQuery.error ? (
        <ErrorMessage
          className="p-4 sm:p-6"
          error={taskQuery.error}
          onRetry={() => void taskQuery.refetch()}
        />
      ) : (
        <TasksSkeleton />
      );
    }
    if (tasks.length === 0 && activeFilterCount > 0) {
      return (
        <StateMessage
          className="m-4 sm:m-6"
          title="No task matches these filters"
          action={
            <Button variant="outline" onClick={projectView.clearFilters}>
              Clear filters
            </Button>
          }
        />
      );
    }
    if (tasks.length === 0 && view !== "board") {
      return (
        <StateMessage
          className="m-4 sm:m-6"
          title="The yard is empty"
          action={
            canEdit ? (
              <Button onClick={() => setNewTaskStatus("TODO")}>
                <PlusIcon /> New task
              </Button>
            ) : null
          }
        >
          {canEdit
            ? "Add the first task and it will roll onto track 1."
            : "Nobody has added a task yet."}
        </StateMessage>
      );
    }

    const shared = { tasks, onOpenTask: projectView.openTask };
    switch (view) {
      case "board":
        return (
          <BoardView
            {...shared}
            projectId={project.id}
            canEdit={canEdit}
            hasMore={taskQuery.hasNextPage}
            onAddTask={setNewTaskStatus}
          />
        );
      case "list":
        return <ListView {...shared} />;
      case "yard":
        return (
          <Suspense fallback={<TasksSkeleton />}>
            <YardView {...shared} hasMore={taskQuery.hasNextPage} />
          </Suspense>
        );
    }
  };

  return (
    <>
      <title>{`${project.name} | Switchyard`}</title>
      <div className="grid gap-4 px-4 pt-5 pb-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="min-w-0 truncate text-3xl font-extrabold tracking-tight">
            {project.name}
          </h1>
          <LiveIndicator isLive={isLive} />
          <div className="flex items-center gap-2 max-sm:w-full sm:ml-auto">
            <Tabs
              value={view}
              onValueChange={(value) => projectView.setView(value as View)}
            >
              <TabsList aria-label="View">
                {viewTabs.map(({ value, label, icon: Icon }) => (
                  <TabsTrigger key={value} value={value}>
                    <Icon className="max-sm:hidden" /> {label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <ButtonLink
              to={`/projects/${project.id}/settings`}
              aria-label="Project settings and members"
              variant="outline"
              size="icon"
              className="max-sm:ml-auto"
            >
              <SettingsIcon />
            </ButtonLink>
            {canEdit ? (
              <Button onClick={() => setNewTaskStatus("TODO")}>
                <PlusIcon /> New task
              </Button>
            ) : null}
          </div>
        </div>
        <FilterBar project={project} {...projectView} />
      </div>

      {renderTasks()}

      {taskQuery.hasNextPage ? (
        <div className="flex justify-center p-4">
          <Button
            variant="outline"
            disabled={taskQuery.isFetchingNextPage}
            onClick={() => void taskQuery.fetchNextPage()}
          >
            {taskQuery.isFetchingNextPage ? "Loading" : "Load more tasks"}
          </Button>
        </div>
      ) : null}

      <CreateTaskDialog
        project={project}
        status={newTaskStatus}
        onClose={() => setNewTaskStatus(null)}
      />
      <TaskSheet
        project={project}
        taskId={openTaskId}
        onClose={projectView.closeTask}
      />
    </>
  );
}

function LiveIndicator({ isLive }: { isLive: boolean }) {
  return (
    <p
      className="flex items-center gap-1.5 text-sm text-muted-foreground"
      role="status"
    >
      <span
        aria-hidden="true"
        className={cn(
          "mb-px size-2 rounded-full transition-colors duration-300",
          isLive ? "bg-(--priority-low)" : "bg-(--priority-high)",
        )}
      />
      {isLive ? "Live" : "Reconnecting"}
    </p>
  );
}

function ProjectSkeleton() {
  return (
    <div aria-busy="true">
      <div className="grid gap-4 px-4 pt-5 pb-3 sm:px-6">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-9 w-full max-w-xl" />
      </div>
      <TasksSkeleton />
    </div>
  );
}

function TasksSkeleton() {
  return (
    <div
      className="grid gap-4 p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-4"
      aria-busy="true"
    >
      {[1, 2, 3, 4].map((column) => (
        <div key={column} className="grid content-start gap-2">
          <Skeleton className="h-8" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ))}
    </div>
  );
}
