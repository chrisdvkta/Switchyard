import { PencilIcon } from "lucide-react";
import { type FormEvent, lazy, Suspense, useState } from "react";
import type { Project, Task } from "@/api/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { can } from "@/queries/projects";
import { useUpdateTask } from "@/queries/tasks";

const Markdown = lazy(() => import("@/components/Markdown"));

export function DescriptionEditor({
  project,
  task,
}: {
  project: Project;
  task: Task;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const updateTask = useUpdateTask(project.id);
  const canEdit = can(project, "task:write");

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("description"));
    updateTask.mutate({
      taskId: task.id,
      changes: { description: text.trim() || null },
    });
    setIsEditing(false);
  };

  return (
    <section className="grid gap-2">
      <div className="flex h-8 items-center justify-between">
        <h3 className="font-bold">Description</h3>
        {canEdit && !isEditing ? (
          <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
            <PencilIcon /> Edit
            <span className="sr-only">description</span>
          </Button>
        ) : null}
      </div>
      {isEditing ? (
        <form onSubmit={handleSubmit} className="grid gap-2">
          <Textarea
            name="description"
            aria-label="Description, in Markdown"
            defaultValue={task.description ?? ""}
            rows={7}
            maxLength={10_000}
            autoFocus
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              Save description
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : task.description ? (
        <Suspense
          fallback={<p className="whitespace-pre-wrap">{task.description}</p>}
        >
          <Markdown>{task.description}</Markdown>
        </Suspense>
      ) : (
        <p className="text-muted-foreground">No description.</p>
      )}
    </section>
  );
}
