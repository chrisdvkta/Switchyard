import { useQuery } from "@tanstack/react-query";
import {
  DownloadIcon,
  FileTextIcon,
  Trash2Icon,
  UploadIcon,
} from "lucide-react";
import { type DragEvent, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/api/client";
import type { Attachment, Project, Task } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { displayName } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatFileSize } from "@/lib/format";
import { cn } from "@/lib/utils";
import { can } from "@/queries/projects";
import { useAttachments } from "@/queries/taskResources";
import { useCurrentUser } from "@/session/SessionProvider";

const MAX_SIZE = 20 * 1024 * 1024;
const ACCEPTED = "image/jpeg,image/png,image/gif,image/webp,application/pdf";

async function saveFile(attachment: Attachment) {
  const url = URL.createObjectURL(await api.file(attachment.url));
  const link = document.createElement("a");
  link.href = url;
  link.download = attachment.fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function AttachmentSection({
  project,
  task,
}: {
  project: Project;
  task: Task;
}) {
  const { list, upload, remove } = useAttachments(project.id, task.id);
  const currentUser = useCurrentUser();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDropTarget, setIsDropTarget] = useState(false);
  const canUpload = can(project, "attachment:write");

  const uploadFiles = async (files: FileList) => {
    for (const file of files) {
      if (file.size > MAX_SIZE) {
        toast.error(`${file.name} is larger than 20 MB`);
        continue;
      }
      // One at a time. Failures are shown by the mutation.
      await upload.mutateAsync(file).catch(() => {});
    }
  };

  const dropHandlers = canUpload
    ? {
        onDragOver: (event: DragEvent) => {
          event.preventDefault();
          setIsDropTarget(true);
        },
        onDragLeave: () => setIsDropTarget(false),
        onDrop: (event: DragEvent) => {
          event.preventDefault();
          setIsDropTarget(false);
          void uploadFiles(event.dataTransfer.files);
        },
      }
    : {};

  return (
    <section
      {...dropHandlers}
      aria-label="Files"
      className={cn(
        "grid gap-2 rounded-lg outline-2 outline-offset-8 outline-transparent outline-dashed transition-[outline-color] duration-150",
        isDropTarget && "outline-primary",
      )}
    >
      <div className="flex h-8 items-center justify-between">
        <h3 className="font-bold">Files</h3>
        {canUpload ? (
          <>
            <input
              ref={inputRef}
              type="file"
              multiple
              hidden
              accept={ACCEPTED}
              aria-label="Choose files"
              onChange={(event) => {
                const { files } = event.target;
                if (files) {
                  void uploadFiles(files).finally(() => {
                    event.target.value = "";
                  });
                }
              }}
            />
            <Button
              variant="ghost"
              size="sm"
              disabled={upload.isPending}
              onClick={() => inputRef.current?.click()}
            >
              <UploadIcon /> {upload.isPending ? "Uploading" : "Upload"}
            </Button>
          </>
        ) : null}
      </div>
      {list.isPending ? <Skeleton className="h-14" /> : null}
      {list.error ? (
        <p role="alert" className="text-destructive">
          {list.error.message}
        </p>
      ) : null}
      {list.data?.length === 0 ? (
        <p className="text-muted-foreground">
          {canUpload
            ? "Drop images or PDFs here, up to 20 MB each."
            : "No files."}
        </p>
      ) : null}
      {list.data?.length ? (
        <ul className="grid gap-1.5">
          {list.data.map((attachment) => (
            <AttachmentRow
              key={attachment.id}
              attachment={attachment}
              onDelete={
                attachment.uploaderId === currentUser.id ||
                can(project, "attachment:moderate")
                  ? () => remove.mutate(attachment.id)
                  : undefined
              }
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function AttachmentRow({
  attachment,
  onDelete,
}: {
  attachment: Attachment;
  onDelete?: () => void;
}) {
  return (
    <li className="flex items-center gap-3 rounded-lg border bg-card p-2">
      <Thumbnail attachment={attachment} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{attachment.fileName}</p>
        <p className="truncate text-xs text-muted-foreground">
          {formatFileSize(attachment.size)}, {displayName(attachment.uploader)}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Download ${attachment.fileName}`}
        onClick={() =>
          saveFile(attachment).catch((error: Error) =>
            toast.error(error.message),
          )
        }
      >
        <DownloadIcon />
      </Button>
      {onDelete ? (
        <ConfirmDialog
          trigger={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${attachment.fileName}`}
            >
              <Trash2Icon />
            </Button>
          }
          title="Delete this file?"
          actionLabel="Delete file"
          onConfirm={onDelete}
        >
          "{attachment.fileName}" is deleted for everyone in the project.
        </ConfirmDialog>
      ) : null}
    </li>
  );
}

function Thumbnail({ attachment }: { attachment: Attachment }) {
  const isImage = attachment.mimeType.startsWith("image/");
  const { data: blob } = useQuery({
    queryKey: ["file", attachment.id],
    queryFn: () => api.file(attachment.url),
    enabled: isImage,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );

  return (
    <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-muted text-muted-foreground">
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <FileTextIcon className="size-5" aria-hidden="true" />
      )}
    </span>
  );
}
