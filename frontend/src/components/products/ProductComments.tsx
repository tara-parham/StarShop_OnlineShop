import { useId, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FiThumbsDown, FiThumbsUp } from "react-icons/fi";
import type { CommentReaction, ProductComment } from "../../types/product";
import { Button } from "../ui/Button";
import { DeleteCommentButton } from "./DeleteCommentButton";

interface CommentInput {
  body: string;
  name?: string;
  parentId?: string;
}

interface DiscussionActions {
  isGuest: boolean;
  onComment: (input: CommentInput) => Promise<void>;
  onReaction: (id: string, reaction: CommentReaction | null) => Promise<void>;
  moderationProductId?: string;
}

const formatTimestamp = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

function CommentForm({ isGuest, onComment, parent, onClose }: Pick<DiscussionActions, "isGuest" | "onComment"> & {
  parent?: ProductComment;
  onClose?: () => void;
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [body, setBody] = useState("");
  const post = useMutation({
    mutationFn: onComment,
    onSuccess: () => {
      setBody("");
      onClose?.();
    },
  });

  return (
    <form onSubmit={(event) => {
      event.preventDefault();
      if (body.trim() && !post.isPending) {
        post.mutate({ body: body.trim(), name: isGuest ? name.trim() : undefined, parentId: parent?.id });
      }
    }}>
      <fieldset disabled={post.isPending} className="min-w-0 space-y-3">
        {isGuest && (
          <div className="max-w-xs">
            <label htmlFor={`${id}-name`} className="field-label">Name (optional)</label>
            <input
              id={`${id}-name`}
              className="field-input"
              autoComplete="name"
              maxLength={100}
              placeholder="Anonymous"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
        )}
        <div>
          <label htmlFor={`${id}-body`} className="field-label [wrap:anywhere]">
            {parent ? `Reply to ${parent.authorName}` : "Leave a comment"}
          </label>
          <textarea
            id={`${id}-body`}
            className="field-input resize-y"
            required
            autoFocus={Boolean(parent)}
            rows={3}
            maxLength={2000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" size="sm" disabled={!body.trim()}>
            {post.isPending ? "Posting…" : parent ? "Post reply" : "Post comment"}
          </Button>
          {parent && <Button type="button" size="sm" variant="outline" onClick={onClose}>Cancel</Button>}
        </div>
      </fieldset>
      {post.isSuccess && !parent && <p role="status" className="mt-2 text-sm">Your comment was posted.</p>}
      {post.isError && <p role="alert" className="mt-2 text-sm text-primary">{post.error.message}</p>}
    </form>
  );
}

function CommentThread({ comment, replies, actions, depth }: {
  comment: ProductComment;
  replies: Map<string | null, ProductComment[]>;
  actions: DiscussionActions;
  depth: number;
}) {
  const [replying, setReplying] = useState(false);
  const replyButton = useRef<HTMLButtonElement>(null);
  const replyId = useId();
  const react = useMutation({ mutationFn: (reaction: CommentReaction | null) => actions.onReaction(comment.id, reaction) });
  const children = replies.get(comment.id);

  function closeReply() {
    setReplying(false);
    replyButton.current?.focus();
  }

  return (
    <li className="min-w-0">
      <article className="rounded-xl border border-gray-200 p-3 sm:p-4 dark:border-slate-700">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-semibold text-gray-900 [wrap:anywhere] dark:text-slate-100">{comment.authorName}</span>
          <time dateTime={comment.createdAt} className="text-xs text-gray-600 dark:text-slate-400">
            {formatTimestamp.format(new Date(comment.createdAt))}
          </time>
        </div>
        <p className="my-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-700 [wrap:anywhere] dark:text-slate-200">{comment.body}</p>
        <div className="flex flex-wrap gap-x-2 gap-y-1">
          {([
            { value: "like", label: "Like", count: comment.likes, Icon: FiThumbsUp },
            { value: "dislike", label: "Dislike", count: comment.dislikes, Icon: FiThumbsDown },
          ] as const).map(({ value, label, count, Icon }) => (
            <Button
              key={value}
              type="button"
              size="sm"
              variant={comment.myReaction === value ? "primary" : "outline"}
              aria-label={`${label} (${count})`}
              aria-pressed={comment.myReaction === value}
              disabled={react.isPending}
              onClick={() => react.mutate(comment.myReaction === value ? null : value)}
            >
              <Icon aria-hidden="true" /> {count}
            </Button>
          ))}
          <Button
            ref={replyButton}
            type="button"
            size="sm"
            variant="outline"
            aria-expanded={replying}
            aria-controls={replying ? replyId : undefined}
            onClick={() => setReplying(!replying)}
          >
            Reply
          </Button>
          {actions.moderationProductId && (
            <DeleteCommentButton productId={actions.moderationProductId} commentId={comment.id} authorName={comment.authorName} />
          )}
        </div>
        {react.isError && <p role="alert" className="mt-2 text-sm text-primary">{react.error.message}</p>}
        {replying && (
          <div id={replyId} className="mt-4 border-t border-gray-200 pt-3 dark:border-slate-700">
            <CommentForm isGuest={actions.isGuest} onComment={actions.onComment} parent={comment} onClose={closeReply} />
          </div>
        )}
      </article>
      {children && (
        <ul className={`mt-3 space-y-3 ${depth < 2 ? "ml-2 border-l border-gray-200 pl-2 sm:ml-4 sm:pl-4 dark:border-slate-700" : ""}`}>
          {children.map((child) => (
            <CommentThread key={child.id} comment={child} replies={replies} actions={actions} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function ProductComments({ comments, actions }: { comments: ProductComment[]; actions: DiscussionActions }) {
  const replies = new Map<string | null, ProductComment[]>();
  for (const comment of comments) {
    const siblings = replies.get(comment.parentId);
    if (siblings) siblings.push(comment);
    else replies.set(comment.parentId, [comment]);
  }
  const roots = replies.get(null);

  return (
    <>
      <CommentForm isGuest={actions.isGuest} onComment={actions.onComment} />
      {roots?.length ? (
        <ul className="mt-6 space-y-4">
          {roots.slice().reverse().map((comment) => (
            <CommentThread key={comment.id} comment={comment} replies={replies} actions={actions} depth={0} />
          ))}
        </ul>
      ) : <p className="mt-6 text-sm text-gray-600 dark:text-slate-300">No comments yet. Be the first to share your thoughts.</p>}
    </>
  );
}
