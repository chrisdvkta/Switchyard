import { type ReactElement, useState } from "react";
import { useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCreateProject } from "@/queries/projects";
import { ProjectForm, type ProjectFormValues } from "./ProjectForm";

export function CreateProjectDialog({ trigger }: { trigger: ReactElement }) {
  const [isOpen, setIsOpen] = useState(false);
  const createProject = useCreateProject();
  const navigate = useNavigate();

  const handleSubmit = (values: ProjectFormValues) =>
    createProject.mutate(values, {
      onSuccess: ({ id }) => navigate(`/projects/${id}`),
    });

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        createProject.reset();
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
        </DialogHeader>
        <ProjectForm error={createProject.error} onSubmit={handleSubmit}>
          <Button type="submit" disabled={createProject.isPending}>
            Create project
          </Button>
        </ProjectForm>
      </DialogContent>
    </Dialog>
  );
}
