import { Trash2Icon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/api/client";
import type { Project } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FormField } from "@/components/FormField";
import { TagChip } from "@/components/TagChip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { nextTagColor, tagColors } from "@/lib/domain";
import { can, useCreateTag, useDeleteTag, useTags } from "@/queries/projects";
import { SettingsSection } from "./SettingsSection";

export function TagSection({ project }: { project: Project }) {
  const { data: tags, error } = useTags(project.id);
  const deleteTag = useDeleteTag(project.id);

  return (
    <SettingsSection title="Tags">
      {can(project, "tag:write") ? <CreateTag projectId={project.id} /> : null}
      {error ? (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      ) : null}
      {tags?.length === 0 ? (
        <p className="text-muted-foreground">No tags yet.</p>
      ) : null}
      {tags?.length ? (
        <ul className="divide-y rounded-lg border bg-card">
          {tags.map((tag) => (
            <li
              key={tag.id}
              className="flex h-12 items-center justify-between px-3 sm:px-4"
            >
              <TagChip tag={tag} className="text-sm" />
              {can(project, "tag:delete") ? (
                <ConfirmDialog
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete tag ${tag.name}`}
                    >
                      <Trash2Icon />
                    </Button>
                  }
                  title={`Delete the tag "${tag.name}"?`}
                  actionLabel="Delete tag"
                  onConfirm={() =>
                    deleteTag.mutate(tag.id, {
                      onError: (failure) => toast.error(failure.message),
                    })
                  }
                >
                  It is taken off every task in this project.
                </ConfirmDialog>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </SettingsSection>
  );
}

function CreateTag({ projectId }: { projectId: string }) {
  const createTag = useCreateTag(projectId);
  const [name, setName] = useState("");
  const [color, setColor] = useState(() => nextTagColor(0));
  const { error } = createTag;
  const nameError =
    error instanceof ApiError
      ? (error.fieldErrors.name ?? error.message)
      : error?.message;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    createTag.mutate({ name, color }, { onSuccess: () => setName("") });
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-wrap items-start gap-x-4 gap-y-3"
    >
      <FormField label="New tag" error={nameError} className="min-w-48 flex-1">
        {(props) => (
          <Input
            {...props}
            value={name}
            maxLength={30}
            autoComplete="off"
            className="bg-card"
            onChange={(event) => setName(event.target.value)}
          />
        )}
      </FormField>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm leading-none font-medium">
          Color
        </legend>
        <div className="flex h-9 items-center gap-1.5">
          {tagColors.map((option) => (
            <input
              key={option.value}
              type="radio"
              name="color"
              aria-label={option.name}
              checked={color === option.value}
              onChange={() => setColor(option.value)}
              className="size-6 cursor-pointer appearance-none rounded-full outline-offset-2 checked:outline-2 checked:outline-foreground focus-visible:ring-3 focus-visible:ring-ring"
              style={{ backgroundColor: option.value }}
            />
          ))}
        </div>
      </fieldset>
      <Button
        type="submit"
        variant="secondary"
        className="sm:mt-[1.35rem]"
        disabled={!name.trim() || createTag.isPending}
      >
        Create tag
      </Button>
    </form>
  );
}
