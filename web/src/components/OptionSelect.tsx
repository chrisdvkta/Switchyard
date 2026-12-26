import type { ReactNode } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export type Option<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  description?: string;
};

/** A select for a short, fixed list of choices. */
export function OptionSelect<T extends string>({
  value,
  options,
  onChange,
  disabled,
  className,
  size,
  ...labelling
}: {
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "default";
  id?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}) {
  const selected = options.find((option) => option.value === value);
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next !== null && next !== value) onChange(next as T);
      }}
    >
      <SelectTrigger className={className} size={size} {...labelling}>
        <SelectValue>
          {selected?.icon}
          <span className="truncate pt-0.5">{selected?.label}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="min-w-48">
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.icon}
            <span className="grid pt-0.5">
              {option.label}
              {option.description ? (
                <span className="text-xs text-muted-foreground">
                  {option.description}
                </span>
              ) : null}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
