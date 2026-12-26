import { type FormEvent, type KeyboardEvent, useState } from "react";
import type { Comment, Project, Task } from "@/api/types";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ProfileCard } from "@/components/ProfileCard";
import { UserAvatar } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, formatRelative } from "@/lib/format";
import { can } from "@/queries/projects";
import { useComments } from "@/queries/taskResources";
import { useCurrentUser } from "@/session/SessionProvider";

const MAX_LENGTH = 5000;

/** Ctrl or Cmd with Enter sends, plain Enter starts a new line. */
function submitOnShortcut(event: KeyboardEvent<HTMLTextAreaElement>) {
  if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }
}

export function CommentSection({
  project,
  task,
}: {
  project: Project;
  task: Task;
}) {
  const { list, add, edit, remove } = useComments(project.id, task.id);
  const currentUser = useCurrentUser();
  const [draft, setDraft] = useState("");
  const canComment = can(project, "comment:write");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (content) add.mutate(content, { onSuccess: () => setDraft("") });
  };

  return (
    <section aria-label="Comments" className="grid gap-3">
      <h3 className="font-bold">Comments</h3>
      {list.isPending ? <Skeleton className="h-16" /> : null}
      {list.error ? (
        <p role="alert" className="text-destructive">
          {list.error.message}
        </p>
      ) : null}
      {list.data?.length === 0 ? (
        <p className="text-muted-foreground">No comments yet.</p>
      ) : null}
      <ol className="grid gap-4">
        {list.data?.map((comment) => {
          const isMine = comment.authorId === currentUser.id;
          return (
            <CommentItem
              key={comment.id}
              comment={comment}
              onEdit={
                isMine && canComment
                  ? (content) => edit.mutate({ id: comment.id, content })
                  : undefined
              }
              onDelete={
                (isMine && canComment) || can(project, "comment:moderate")
                  ? () => remove.mutate(comment.id)
                  : undefined
              }
            />
          );
        })}
      </ol>
      {canComment ? (
        <form onSubmit={handleSubmit} className="grid gap-2">
          <Textarea
            aria-label="Write a comment"
            placeholder="Write a comment"
            rows={2}
            maxLength={MAX_LENGTH}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={submitOnShortcut}
          />
          <Button
            type="submit"
            variant="secondary"
            className="justify-self-start"
            disabled={!draft.trim() || add.isPending}
          >
            Comment
          </Button>
        </form>
      ) : null}
    </section>
  );
}

function CommentItem({
  comment,
  onEdit,
  onDelete,
}: {
  comment: Comment;
  onEdit?: (content: string) => void;
  onDelete?: () => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const isEdited = comment.updatedAt !== comment.createdAt;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = String(new FormData(event.currentTarget).get("content"));
    const content = text.trim();
    if (content && content !== comment.content) onEdit?.(content);
    setIsEditing(false);
  };

  return (
    <li className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
      <UserAvatar user={comment.author} className="row-span-2 mt-0.5 size-7" />
      <div className="flex flex-wrap items-baseline gap-x-2">
        <ProfileCard user={comment.author} />
        <time
          dateTime={comment.createdAt}
          title={formatDateTime(comment.createdAt)}
          className="text-xs text-muted-foreground"
        >
          {formatRelative(comment.createdAt)}
          {isEdited ? ", edited" : null}
        </time>
      </div>
      {isEditing ? (
        <form onSubmit={handleSubmit} className="grid gap-2">
          <Textarea
            name="content"
            aria-label="Edit comment"
            defaultValue={comment.content}
            maxLength={MAX_LENGTH}
            rows={3}
            autoFocus
            onKeyDown={submitOnShortcut}
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm">
              Save comment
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
      ) : (
        <div>
          <p className="leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
            {comment.content}
          </p>
          <div className="-ml-2.5 flex">
            {onEdit ? (
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground"
                onClick={() => setIsEditing(true)}
              >
                Edit<span className="sr-only"> comment</span>
              </Button>
            ) : null}
            {onDelete ? (
              <ConfirmDialog
                trigger={
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                  >
                    Delete<span className="sr-only"> comment</span>
                  </Button>
                }
                title="Delete this comment?"
                actionLabel="Delete comment"
                onConfirm={onDelete}
              >
                It disappears for everyone. This cannot be undone.
              </ConfirmDialog>
            ) : null}
          </div>
        </div>
      )}
    </li>
  );
}
