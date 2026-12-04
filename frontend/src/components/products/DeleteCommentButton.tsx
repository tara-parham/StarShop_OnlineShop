import { useId, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type { CommentHistoryEntry, ManagedComment } from "../../types/account";
import type { ProductFeedbackData } from "../../types/product";
import { Button } from "../ui/Button";

export function DeleteCommentButton({ productId, commentId, authorName }: {
  productId: string;
  commentId: string;
  authorName: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const confirmationId = useId();
  const client = useQueryClient();
  const remove = useMutation({
    mutationFn: async () => {
      const result = await api<{ deletedIds: string[] }>(
        `/products/${encodeURIComponent(productId)}/comments/${encodeURIComponent(commentId)}`,
        { method: "DELETE" },
      );
      const deleted = new Set(result.deletedIds);
      const feedback = { queryKey: ["product-feedback", productId] };
      const history = { queryKey: ["comment-history"] };
      const management = { queryKey: ["admin-comments"] };
      await Promise.all([feedback, history, management].map((filters) => client.cancelQueries(filters)));
      client.setQueriesData<ProductFeedbackData>(feedback, (current) => current && {
        ...current,
        comments: current.comments.filter(({ id }) => !deleted.has(id)),
      });
      client.setQueriesData<CommentHistoryEntry[]>(history, (current) => current?.filter(({ id }) => !deleted.has(id)));
      client.setQueriesData<ManagedComment[]>(management, (current) => current?.filter(({ id }) => !deleted.has(id)));
    },
  });

  return (
    <div className={confirming ? "w-full" : undefined}>
      <Button
        type="button"
        size="sm"
        variant="outline"
        aria-label={`Delete comment by ${authorName}`}
        aria-expanded={confirming}
        aria-controls={confirming ? confirmationId : undefined}
        disabled={remove.isPending}
        onClick={() => { setConfirming(!confirming); remove.reset(); }}
      >
        Delete
      </Button>
      {confirming && (
        <div id={confirmationId} className="mt-2 rounded-lg border border-rose-200 p-3 dark:border-rose-800">
          <p className="mb-2 text-sm">Delete this comment and all its replies?</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={remove.isPending} onClick={() => remove.mutate()}>
              {remove.isPending ? "Deleting…" : "Confirm delete"}
            </Button>
            <Button type="button" size="sm" variant="outline" disabled={remove.isPending} onClick={() => {
              setConfirming(false);
              remove.reset();
            }}>
              Cancel
            </Button>
          </div>
          {remove.isError && <p role="alert" className="mt-2 text-sm text-primary">{remove.error.message}</p>}
        </div>
      )}
    </div>
  );
}
