const dayFormat = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
});
const dayWithYearFormat = new Intl.DateTimeFormat(undefined, {
  day: "numeric",
  month: "short",
  year: "numeric",
});
const dateTimeFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});
const relativeFormat = new Intl.RelativeTimeFormat(undefined, {
  numeric: "auto",
});

export function formatDay(iso: string): string {
  const date = new Date(iso);
  const isThisYear = date.getFullYear() === new Date().getFullYear();
  return (isThisYear ? dayFormat : dayWithYearFormat).format(date);
}

export const formatDateTime = (iso: string) =>
  dateTimeFormat.format(new Date(iso));

const relativeUnits = [
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
] as const;

export function formatRelative(iso: string): string {
  const seconds = (new Date(iso).getTime() - Date.now()) / 1000;
  if (Math.abs(seconds) > 7 * 86_400) return formatDay(iso);
  for (const [unit, size] of relativeUnits) {
    if (Math.abs(seconds) >= size) {
      return relativeFormat.format(Math.round(seconds / size), unit);
    }
  }
  return "just now";
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
}

// People pick a day, the API stores a moment. A task is due at the end of that
// day in the reader's time zone, so it is not overdue while the day lasts.
export const dayToIso = (day: string, time = "23:59:59") =>
  new Date(`${day}T${time}`).toISOString();

export function isoToDay(iso: string): string {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
