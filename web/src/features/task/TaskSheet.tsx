import { Trash2Icon, XIcon } from "lucide-react";
import { toast } from "sonner";
import type { Project, Tag, Task } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FormField } from "@/components/FormField";
import { OptionSelect } from "@/components/OptionSelect";
import { ErrorMessage } from "@/components/StateMessage";
import { TagChip } from "@/components/TagChip";
import { displayName } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { dayToIso, formatRelative, isoToDay } from "@/lib/format";
import { can } from "@/queries/projects";
import {
  useAssignTask,
  useDeleteTask,
  useSetTaskStatus,
  useTask,
  useToggleTaskTag,
  useUpdateTask,
} from "@/queries/tasks";
import { AttachmentSection } from "./AttachmentSection";
import { CommentSection } from "./CommentSection";
import { DescriptionEditor } from "./DescriptionEditor";
import {
  assigneeOptions,
  findMember,
  priorityOptions,
  statusOptions,
  UNASSIGNED,
} from "./options";
import { TagPicker } from "./TagPicker";
import { TitleEditor } from "./TitleEditor";

export function TaskSheet({
  project,
  taskId,
  onClose,
}: {
  project: Project;
  taskId: string | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={taskId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="gap-0 overflow-y-auto overscroll-contain">
        {taskId ? (
          <TaskDetails
            key={taskId}
            project={project}
            taskId={taskId}
            onClose={onClose}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function TaskDetails({
  project,
  taskId,
  onClose,
}: {
  project: Project;
  taskId: string;
  onClose: () => void;
}) {
  const { data: task, error, refetch } = useTask(project.id, taskId);

  if (error && !task) {
    return (
      <>
        <SheetTitle className="sr-only">Task</SheetTitle>
        <ErrorMessage
          className="p-6 pt-14"
          error={error}
          onRetry={() => void refetch()}
        />
      </>
    );
  }
  if (!task) {
    return (
      <div className="grid gap-4 p-6 pt-8" aria-busy="true">
        <SheetTitle className="sr-only">Loading task</SheetTitle>
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-32" />
        <Skeleton className="h-24" />
      </div>
    );
  }
  return (
    <div className="grid gap-7 p-5 pb-10 sm:p-6 sm:pb-12">
      <TaskHeader project={project} task={task} />
      <TaskFields project={project} task={task} />
      <DescriptionEditor project={project} task={task} />
      <AttachmentSection project={project} task={task} />
      <CommentSection project={project} task={task} />
      {can(project, "task:delete") ? (
        <DeleteTask projectId={project.id} task={task} onDeleted={onClose} />
      ) : null}
    </div>
  );
}

function TaskHeader({ project, task }: { project: Project; task: Task }) {
  return (
    <header className="grid gap-1 pr-10">
      {/* Names the dialog. The visible title below may be an input. */}
      <SheetTitle className="sr-only">{task.title}</SheetTitle>
      <TitleEditor project={project} task={task} />
      <SheetDescription>
        Added by {displayName(task.createdBy)}, {formatRelative(task.createdAt)}
      </SheetDescription>
    </header>
  );
}

function TaskFields({ project, task }: { project: Project; task: Task }) {
  const canEdit = can(project, "task:write");
  const updateTask = useUpdateTask(project.id);
  const setStatus = useSetTaskStatus(project.id);
  const assignTask = useAssignTask(project.id);
  const toggleTag = useToggleTaskTag(project.id, task.id);

  const handleTagToggle = (tag: Tag, attach: boolean) =>
    toggleTag.mutate({ tagId: tag.id, attach });

  return (
    <section aria-label="Details" className="grid gap-4 sm:grid-cols-2">
      <FormField label="Status">
        {(props) => (
          <OptionSelect
            {...props}
            value={task.status}
            options={statusOptions}
            disabled={!canEdit}
            onChange={(status) => setStatus.mutate({ taskId: task.id, status })}
            className="w-full"
          />
        )}
      </FormField>
      <FormField label="Priority">
        {(props) => (
          <OptionSelect
            {...props}
            value={task.priority}
            options={priorityOptions}
            disabled={!canEdit}
            onChange={(priority) =>
              updateTask.mutate({ taskId: task.id, changes: { priority } })
            }
            className="w-full"
          />
        )}
      </FormField>
      <FormField label="Assignee">
        {(props) => (
          <OptionSelect
            {...props}
            value={task.assigneeId ?? UNASSIGNED}
            options={assigneeOptions(project)}
            disabled={!canEdit}
            onChange={(userId) =>
              assignTask.mutate({
                taskId: task.id,
                assignee: findMember(project, userId),
              })
            }
            className="w-full"
          />
        )}
      </FormField>
      <FormField label="Due date">
        {(props) => (
          <Input
            {...props}
            type="date"
            // Uncontrolled, so that typing a date by keyboard is not disturbed.
            key={task.dueDate}
            defaultValue={task.dueDate ? isoToDay(task.dueDate) : ""}
            disabled={!canEdit}
            onBlur={(event) => {
              const day = event.target.value;
              const current = task.dueDate ? isoToDay(task.dueDate) : "";
              if (day === current || !event.target.validity.valid) return;
              const dueDate = day ? dayToIso(day) : null;
              updateTask.mutate({ taskId: task.id, changes: { dueDate } });
            }}
          />
        )}
      </FormField>
      <div className="grid gap-1.5 sm:col-span-2">
        <h3 className="text-sm font-medium">Tags</h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {task.tags.map((tag) => (
            <span key={tag.id} className="inline-flex items-center">
              <TagChip tag={tag} className={canEdit ? "rounded-r-none" : ""} />
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => handleTagToggle(tag, false)}
                  aria-label={`Remove tag ${tag.name}`}
                  className="grid h-[1.4rem] w-6 place-items-center rounded-r-sm border border-l-0 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <XIcon className="size-3" />
                </button>
              ) : null}
            </span>
          ))}
          {canEdit ? (
            <TagPicker
              project={project}
              selectedIds={task.tags.map(({ id }) => id)}
              onToggle={handleTagToggle}
            />
          ) : task.tags.length === 0 ? (
            <span className="text-sm text-muted-foreground">None</span>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function DeleteTask({
  projectId,
  task,
  onDeleted,
}: {
  projectId: string;
  task: Task;
  onDeleted: () => void;
}) {
  const deleteTask = useDeleteTask(projectId);
  return (
    <footer className="border-t pt-5">
      <ConfirmDialog
        trigger={
          <Button variant="destructive" disabled={deleteTask.isPending}>
            <Trash2Icon /> Delete task
          </Button>
        }
        title="Delete this task?"
        actionLabel="Delete task"
        onConfirm={() =>
          deleteTask.mutate(task.id, {
            onSuccess: () => {
              onDeleted();
              toast.success("Task deleted");
            },
            onError: (error) => toast.error(error.message),
          })
        }
      >
        "{task.title}" is deleted with its comments and files. This cannot be
        undone.
      </ConfirmDialog>
    </footer>
  );
}
