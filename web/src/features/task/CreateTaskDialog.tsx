import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/api/client";
import type { Priority, Project, Status, Tag } from "@/api/types";
import { FormError, FormField } from "@/components/FormField";
import { OptionSelect } from "@/components/OptionSelect";
import { TagChip } from "@/components/TagChip";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { dayToIso } from "@/lib/format";
import { useCreateTask } from "@/queries/tasks";
import {
  assigneeOptions,
  priorityOptions,
  statusOptions,
  UNASSIGNED,
} from "./options";
import { TagPicker } from "./TagPicker";

export function CreateTaskDialog({
  project,
  status,
  onClose,
}: {
  project: Project;
  /** The status to start with. Null keeps the dialog closed. */
  status: Status | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={status !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
        </DialogHeader>
        {status ? (
          <CreateTaskForm
            project={project}
            initialStatus={status}
            onDone={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function CreateTaskForm({
  project,
  initialStatus,
  onDone,
}: {
  project: Project;
  initialStatus: Status;
  onDone: () => void;
}) {
  const createTask = useCreateTask(project.id);
  const [status, setStatus] = useState<Status>(initialStatus);
  const [priority, setPriority] = useState<Priority>("MEDIUM");
  const [assigneeId, setAssigneeId] = useState(UNASSIGNED);
  const [tags, setTags] = useState<Tag[]>([]);

  const { error } = createTask;
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const dueDay = String(form.get("dueDay"));
    createTask.mutate(
      {
        title: String(form.get("title")),
        description: String(form.get("description")) || null,
        status,
        priority,
        dueDate: dueDay ? dayToIso(dueDay) : null,
        assigneeId: assigneeId === UNASSIGNED ? null : assigneeId,
        tagIds: tags.map(({ id }) => id),
      },
      {
        onSuccess: () => {
          toast.success("Task created");
          onDone();
        },
      },
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      onInput={error ? createTask.reset : undefined}
      noValidate
      className="grid gap-4"
    >
      {hasFieldErrors ? null : <FormError error={error} />}
      <FormField label="Title" error={fieldErrors.title}>
        {(props) => (
          <Input {...props} name="title" maxLength={200} autoComplete="off" />
        )}
      </FormField>
      <FormField
        label="Description"
        hint="You can use Markdown"
        error={fieldErrors.description}
      >
        {(props) => (
          <Textarea {...props} name="description" rows={4} maxLength={10_000} />
        )}
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Status">
          {(props) => (
            <OptionSelect
              {...props}
              value={status}
              options={statusOptions}
              onChange={setStatus}
              className="w-full"
            />
          )}
        </FormField>
        <FormField label="Priority">
          {(props) => (
            <OptionSelect
              {...props}
              value={priority}
              options={priorityOptions}
              onChange={setPriority}
              className="w-full"
            />
          )}
        </FormField>
        <FormField label="Assignee" error={fieldErrors.assigneeId}>
          {(props) => (
            <OptionSelect
              {...props}
              value={assigneeId}
              options={assigneeOptions(project)}
              onChange={setAssigneeId}
              className="w-full"
            />
          )}
        </FormField>
        <FormField label="Due date" error={fieldErrors.dueDate}>
          {(props) => <Input {...props} name="dueDay" type="date" />}
        </FormField>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        {tags.map((tag) => (
          <TagChip key={tag.id} tag={tag} />
        ))}
        <TagPicker
          project={project}
          selectedIds={tags.map(({ id }) => id)}
          onToggle={(tag, isSelected) =>
            setTags((current) =>
              isSelected
                ? [...current, tag]
                : current.filter(({ id }) => id !== tag.id),
            )
          }
        />
      </div>
      <Button type="submit" disabled={createTask.isPending}>
        {createTask.isPending ? "Creating" : "Create task"}
      </Button>
    </form>
  );
}
