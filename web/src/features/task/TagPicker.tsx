import { CheckIcon, PlusIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Project, Tag } from "@/api/types";
import { TagChip } from "@/components/TagChip";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { tagColors } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { can, useCreateTag, useTags } from "@/queries/projects";

/** Chooses tags of the project, and creates missing ones on the spot. */
export function TagPicker({
  project,
  selectedIds,
  onToggle,
}: {
  project: Project;
  selectedIds: string[];
  onToggle: (tag: Tag, isSelected: boolean) => void;
}) {
  const { data: tags = [] } = useTags(project.id);
  const createTag = useCreateTag(project.id);
  const [search, setSearch] = useState("");

  const name = search.trim();
  const exists = tags.some(
    (tag) => tag.name.toLowerCase() === name.toLowerCase(),
  );
  const canCreate = name !== "" && !exists && can(project, "tag:write");

  const handleCreate = () =>
    createTag.mutate(
      { name, color: tagColors[tags.length % tagColors.length] ?? "#5B6660" },
      {
        onSuccess: (tag) => {
          setSearch("");
          onToggle(tag, true);
        },
        onError: (error) => toast.error(error.message),
      },
    );

  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="outline" size="sm" aria-label="Edit tags" />}
      >
        <PlusIcon /> Tag
      </PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start">
        <Command>
          <CommandInput
            placeholder="Find or create a tag"
            value={search}
            onValueChange={setSearch}
            maxLength={30}
          />
          <CommandList>
            <CommandGroup>
              {tags.map((tag) => {
                const isSelected = selectedIds.includes(tag.id);
                return (
                  <CommandItem
                    key={tag.id}
                    value={tag.name}
                    onSelect={() => onToggle(tag, !isSelected)}
                  >
                    <TagChip tag={tag} />
                    <CheckIcon
                      className={cn("ml-auto", !isSelected && "invisible")}
                    />
                    {isSelected ? (
                      <span className="sr-only">Selected</span>
                    ) : null}
                  </CommandItem>
                );
              })}
              {canCreate ? (
                <CommandItem
                  value={name}
                  onSelect={handleCreate}
                  disabled={createTag.isPending}
                >
                  <PlusIcon /> Create "{name}"
                </CommandItem>
              ) : null}
              {tags.length === 0 && !canCreate ? (
                <p className="p-2 text-sm text-muted-foreground">
                  No tags yet. Type a name to create one.
                </p>
              ) : null}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
