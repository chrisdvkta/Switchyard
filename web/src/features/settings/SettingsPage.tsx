import { ArrowLeftIcon } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import type { Project } from "@/api/types";
import { ButtonLink } from "@/components/ButtonLink";
import HoldButton from "@/components/reactbits/HoldButton";
import { ErrorMessage } from "@/components/StateMessage";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectForm } from "@/features/projects/ProjectForm";
import {
  can,
  useDeleteProject,
  useLeaveProject,
  useProject,
  useUpdateProject,
} from "@/queries/projects";
import { useProjectRoom } from "@/session/RealtimeProvider";
import { useCurrentUser } from "@/session/SessionProvider";
import { MemberSection } from "./MemberSection";
import { SettingsSection } from "./SettingsSection";
import { TagSection } from "./TagSection";

export default function SettingsPage() {
  const { projectId = "" } = useParams();
  const { data: project, error, refetch } = useProject(projectId);
  useProjectRoom(projectId);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <ButtonLink
        to={`/projects/${projectId}`}
        variant="ghost"
        className="-ml-3.5"
      >
        <ArrowLeftIcon /> Back to the project
      </ButtonLink>
      {project ? (
        <Settings project={project} />
      ) : error ? (
        <ErrorMessage
          className="mt-4"
          error={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <div className="mt-4 grid gap-6" aria-busy="true">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-56" />
        </div>
      )}
    </div>
  );
}

function Settings({ project }: { project: Project }) {
  return (
    <>
      <title>{`${project.name} settings | Switchyard`}</title>
      <h1 className="mt-3 mb-8 text-4xl font-extrabold tracking-tight [overflow-wrap:anywhere]">
        {project.name}
      </h1>
      <div className="grid gap-10">
        {can(project, "project:update") ? (
          <DetailsSection project={project} />
        ) : null}
        <MemberSection project={project} />
        <TagSection project={project} />
        {can(project, "project:delete") ? (
          <DeleteSection project={project} />
        ) : (
          <LeaveSection project={project} />
        )}
      </div>
    </>
  );
}

function DetailsSection({ project }: { project: Project }) {
  const updateProject = useUpdateProject(project.id);
  return (
    <SettingsSection title="Details">
      <ProjectForm
        initial={{
          name: project.name,
          description: project.description ?? "",
        }}
        error={updateProject.error}
        onSubmit={({ name, description }) =>
          updateProject.mutate(
            { name, description: description || null },
            { onSuccess: () => toast.success("Details saved") },
          )
        }
      >
        <Button
          type="submit"
          className="justify-self-start"
          disabled={updateProject.isPending}
        >
          Save details
        </Button>
      </ProjectForm>
    </SettingsSection>
  );
}

function DeleteSection({ project }: { project: Project }) {
  const deleteProject = useDeleteProject(project.id);
  const navigate = useNavigate();
  return (
    <SettingsSection title="Delete project">
      <p className="max-w-prose text-muted-foreground">
        All tasks, comments, files and tags go with it, for every member. This
        cannot be undone.
      </p>
      <div>
        <HoldButton
          size="sm"
          radius={6}
          holdTime={1500}
          glow={false}
          backgroundColor="var(--card)"
          textColor="var(--destructive)"
          fillColor="oklch(0.505 0.19 28)"
          doneLabel="Deleting"
          disabled={deleteProject.isPending}
          onHold={() =>
            deleteProject.mutate(undefined, {
              onSuccess: () => {
                navigate("/projects");
                toast.success(`${project.name} was deleted`);
              },
              onError: (error) => toast.error(error.message),
            })
          }
        >
          Hold to delete the project
        </HoldButton>
      </div>
    </SettingsSection>
  );
}

function LeaveSection({ project }: { project: Project }) {
  const leaveProject = useLeaveProject(project.id);
  const currentUser = useCurrentUser();
  const navigate = useNavigate();
  return (
    <SettingsSection title="Leave project">
      <p className="max-w-prose text-muted-foreground">
        Your tasks stay in the project without an assignee. To come back, an
        admin or the owner has to add you again.
      </p>
      <div>
        <HoldButton
          size="sm"
          radius={6}
          holdTime={1200}
          glow={false}
          backgroundColor="var(--card)"
          textColor="var(--destructive)"
          fillColor="oklch(0.505 0.19 28)"
          doneLabel="Leaving"
          disabled={leaveProject.isPending}
          onHold={() =>
            leaveProject.mutate(currentUser.id, {
              onSuccess: () => navigate("/projects"),
              onError: (error) => toast.error(error.message),
            })
          }
        >
          Hold to leave the project
        </HoldButton>
      </div>
    </SettingsSection>
  );
}
