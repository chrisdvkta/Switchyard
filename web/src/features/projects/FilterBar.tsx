import {
  ArrowDownIcon,
  ArrowUpIcon,
  CalendarIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  type Priority,
  type Project,
  priorities,
  type Status,
  statuses,
} from "@/api/types";
import { FormField } from "@/components/FormField";
import { type Option, OptionSelect } from "@/components/OptionSelect";
import { SignalLamps } from "@/components/SignalLamps";
import { StatusGlyph } from "@/components/StatusGlyph";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { priorityLabels, statusLabels } from "@/lib/domain";
import { dayToIso, formatDay, isoToDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useTags } from "@/queries/projects";
import type { TaskFilters } from "@/queries/tasks";
import { useCurrentUser } from "@/session/SessionProvider";

const ANY = "any";

type FilterBarProps = {
  project: Project;
  filters: TaskFilters;
  activeFilterCount: number;
  setFilters: (changes: Record<string, string | null>) => void;
  clearFilters: () => void;
};

const statusOptions: Option<Status | typeof ANY>[] = [
  { value: ANY, label: "Any status" },
  ...statuses.map((status) => ({
    value: status,
    label: statusLabels[status],
    icon: <StatusGlyph status={status} />,
  })),
];

const priorityOptions: Option<Priority | typeof ANY>[] = [
  { value: ANY, label: "Any priority" },
  ...priorities.map((priority) => ({
    value: priority,
    label: priorityLabels[priority],
    icon: <SignalLamps priority={priority} decorative className="h-5" />,
  })),
];

const sortOptions: Option<TaskFilters["sort"]>[] = [
  { value: "createdAt", label: "Created" },
  { value: "dueDate", label: "Due date" },
  { value: "priority", label: "Priority" },
];

export function FilterBar({
  project,
  filters,
  activeFilterCount,
  setFilters,
  clearFilters,
}: FilterBarProps) {
  const currentUser = useCurrentUser();
  const { data: tags = [] } = useTags(project.id);

  const assigneeOptions = [
    { value: ANY, label: "Anyone" },
    { value: "none", label: "Unassigned" },
    ...project.members.map(({ user }) => ({
      value: user.id,
      label: user.id === currentUser.id ? `${user.name} (you)` : user.name,
      icon: <UserAvatar user={user} className="size-5" />,
    })),
  ];
  const tagOptions = [
    { value: ANY, label: "Any tag" },
    ...tags.map(({ id, name, color }) => ({
      value: id,
      label: name,
      icon: (
        <span
          className="size-2.5 rounded-full"
          style={{ backgroundColor: color }}
        />
      ),
    })),
  ];

  const setOrClear = (name: string) => (value: string) =>
    setFilters({ [name]: value === ANY ? null : value });
  const nextOrder = filters.order === "asc" ? "desc" : "asc";

  return (
    <search className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
      <SearchInput
        value={filters.q ?? ""}
        onChange={(q) => setFilters({ q: q || null })}
      />
      <OptionSelect
        aria-label="Filter by status"
        value={(filters.status as Status | undefined) ?? ANY}
        options={statusOptions}
        onChange={setOrClear("status")}
        className="shrink-0 bg-card"
      />
      <OptionSelect
        aria-label="Filter by priority"
        value={(filters.priority as Priority | undefined) ?? ANY}
        options={priorityOptions}
        onChange={setOrClear("priority")}
        className="shrink-0 bg-card"
      />
      <OptionSelect
        aria-label="Filter by assignee"
        value={filters.assigneeId ?? ANY}
        options={assigneeOptions}
        onChange={setOrClear("assigneeId")}
        className="max-w-48 shrink-0 bg-card"
      />
      {tags.length > 0 ? (
        <OptionSelect
          aria-label="Filter by tag"
          value={filters.tagId ?? ANY}
          options={tagOptions}
          onChange={setOrClear("tagId")}
          className="max-w-40 shrink-0 bg-card"
        />
      ) : null}
      <DueFilter filters={filters} setFilters={setFilters} />
      {activeFilterCount > 0 ? (
        <Button variant="ghost" className="shrink-0" onClick={clearFilters}>
          <XIcon /> Clear
        </Button>
      ) : null}

      <div className="flex shrink-0 items-center gap-1 sm:ml-auto">
        <OptionSelect
          aria-label="Sort by"
          value={filters.sort}
          options={sortOptions}
          onChange={(sort) => setFilters({ sort })}
          className="bg-card"
        />
        <Button
          variant="outline"
          size="icon"
          className="bg-card"
          onClick={() => setFilters({ order: nextOrder })}
          aria-label={
            filters.order === "asc"
              ? "Ascending. Switch to descending"
              : "Descending. Switch to ascending"
          }
        >
          {filters.order === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}
        </Button>
      </div>
    </search>
  );
}

const SEARCH_DELAY_MS = 250;

function SearchInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Follows changes from outside, such as "Clear".
  useEffect(() => setDraft(value), [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <div className="relative w-44 shrink-0 sm:w-52">
      <SearchIcon
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        aria-label="Search task titles"
        placeholder="Search titles"
        className="bg-card pl-8"
        value={draft}
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(
            () => onChange(next.trim()),
            SEARCH_DELAY_MS,
          );
        }}
      />
    </div>
  );
}

function dueLabel({ dueFrom, dueTo }: TaskFilters): string {
  if (dueFrom && dueTo) return `${formatDay(dueFrom)} to ${formatDay(dueTo)}`;
  if (dueFrom) return `Due from ${formatDay(dueFrom)}`;
  if (dueTo) return `Due by ${formatDay(dueTo)}`;
  return "Any due date";
}

function daysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return isoToDay(date.toISOString());
}

function DueFilter({
  filters,
  setFilters,
}: Pick<FilterBarProps, "filters" | "setFilters">) {
  const isActive = Boolean(filters.dueFrom || filters.dueTo);
  const setRange = (from: string | null, to: string | null) =>
    setFilters({
      dueFrom: from && dayToIso(from, "00:00:00"),
      dueTo: to && dayToIso(to),
    });
  const from = filters.dueFrom ? isoToDay(filters.dueFrom) : "";
  const to = filters.dueTo ? isoToDay(filters.dueTo) : "";

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn(
              "shrink-0 bg-card font-normal",
              isActive && "font-medium",
            )}
          />
        }
      >
        <CalendarIcon /> {dueLabel(filters)}
      </PopoverTrigger>
      <PopoverContent className="grid w-64 gap-3" align="start">
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setRange(null, daysFromNow(-1))}
          >
            Before today
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setRange(daysFromNow(0), daysFromNow(7))}
          >
            Next 7 days
          </Button>
        </div>
        <FormField label="From">
          {(props) => (
            <Input
              {...props}
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => setRange(event.target.value, to)}
            />
          )}
        </FormField>
        <FormField label="To">
          {(props) => (
            <Input
              {...props}
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => setRange(from, event.target.value)}
            />
          )}
        </FormField>
        {isActive ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRange(null, null)}
          >
            Any due date
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
