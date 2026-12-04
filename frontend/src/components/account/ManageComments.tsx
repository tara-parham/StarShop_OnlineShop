import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import type { ManagedComment } from "../../types/account";
import { DeleteCommentButton } from "../products/DeleteCommentButton";
import { Button } from "../ui/Button";

const formatTimestamp = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function ManageComments({ userId }: { userId: string }) {
  const query = useQuery({
    queryKey: ["admin-comments", userId],
    queryFn: ({ signal }) => api<ManagedComment[]>("/admin/comments", { signal }),
    retry: 1,
  });

  if (query.isPending) return <p role="status">Loading comments…</p>;
  if (query.isError) return (
    <div role="alert">
      <p>{query.error.message}</p>
      <Button type="button" onClick={() => void query.refetch()} className="mt-3">Try again</Button>
    </div>
  );
  if (!query.data.length) return <p className="surface">There are no product comments yet.</p>;

  return (
    <div
      role="region"
      aria-label="All product comments"
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <table className="w-full min-w-180 table-fixed text-left text-sm">
        <thead className="bg-gray-50 text-gray-900 dark:bg-slate-800 dark:text-slate-100">
          <tr>
            <th scope="col" className="w-[19%] px-4 py-3 font-semibold">Product</th>
            <th scope="col" className="w-[16%] px-4 py-3 font-semibold">Commenter</th>
            <th scope="col" className="px-4 py-3 font-semibold">Comment</th>
            <th scope="col" className="w-[19%] px-4 py-3 font-semibold">Date and time</th>
            <th scope="col" className="w-[23%] px-4 py-3 font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
          {query.data.map((comment) => (
            <tr key={comment.id} className="align-top">
              <td className="px-4 py-3 font-medium wrap:anywhere]">
                <Link to={`/products/${encodeURIComponent(comment.productId)}`} className="text-primary underline">
                  {comment.productName}
                </Link>
              </td>
              <td className="px-4 py-3 [wrap:anywhere]">{comment.authorName}</td>
              <td className="whitespace-pre-wrap px-4 py-3 [wrap:anywhere]">{comment.body}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                <time dateTime={comment.createdAt}>{formatTimestamp.format(new Date(comment.createdAt))}</time>
              </td>
              <td className="px-4 py-3">
                <DeleteCommentButton productId={comment.productId} commentId={comment.id} authorName={comment.authorName} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
