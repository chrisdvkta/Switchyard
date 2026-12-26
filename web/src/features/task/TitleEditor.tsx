import { useState } from "react";
import type { Project, Task } from "@/api/types";
import { can } from "@/queries/projects";
import { useUpdateTask } from "@/queries/tasks";

/** The title is always editable in place. Enter or leaving the field saves. */
export function TitleEditor({
  project,
  task,
}: {
  project: Project;
  task: Task;
}) {
  const updateTask = useUpdateTask(project.id);
  // Null while the person is not typing, so that changes by others show up.
  const [draft, setDraft] = useState<string | null>(null);

  if (!can(project, "task:write")) {
    return (
      <p className="text-2xl leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere]">
        {task.title}
      </p>
    );
  }

  const save = () => {
    const title = draft?.trim();
    setDraft(null);
    if (title && title !== task.title) {
      updateTask.mutate({ taskId: task.id, changes: { title } });
    }
  };

  return (
    <textarea
      aria-label="Title"
      rows={1}
      maxLength={200}
      value={draft ?? task.title}
      onChange={(event) => setDraft(event.target.value.replaceAll("\n", " "))}
      onBlur={save}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.preventDefault();
          event.currentTarget.blur();
        }
        if (event.key === "Escape" && draft !== null) {
          // Undoes the edit instead of closing the panel.
          event.stopPropagation();
          setDraft(null);
        }
      }}
      className="-mx-2 field-sizing-content w-[calc(100%+1rem)] resize-none rounded-md border border-transparent bg-transparent px-2 pt-1.5 pb-0.5 text-2xl leading-tight font-extrabold tracking-tight outline-none transition-[border-color] duration-150 hover:border-input focus:border-ring focus:ring-3 focus:ring-ring/40"
    />
  );
}
