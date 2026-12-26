import type { FormEvent, ReactNode } from "react";
import { ApiError } from "@/api/client";
import { FormError, FormField } from "@/components/FormField";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export type ProjectFormValues = { name: string; description: string };

export function ProjectForm({
  initial,
  error,
  onSubmit,
  children,
}: {
  initial?: ProjectFormValues;
  error: Error | null;
  onSubmit: (values: ProjectFormValues) => void;
  /** The buttons. */
  children: ReactNode;
}) {
  const fieldErrors = error instanceof ApiError ? error.fieldErrors : {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onSubmit({
      name: String(form.get("name")),
      description: String(form.get("description")),
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-4">
      {hasFieldErrors ? null : <FormError error={error} />}
      <FormField label="Name" error={fieldErrors.name}>
        {(props) => (
          <Input
            {...props}
            name="name"
            defaultValue={initial?.name}
            maxLength={80}
            autoComplete="off"
          />
        )}
      </FormField>
      <FormField label="Description (optional)" error={fieldErrors.description}>
        {(props) => (
          <Textarea
            {...props}
            name="description"
            defaultValue={initial?.description}
            maxLength={500}
            rows={3}
          />
        )}
      </FormField>
      {children}
    </form>
  );
}
