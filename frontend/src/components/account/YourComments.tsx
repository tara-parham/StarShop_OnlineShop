import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import type { CommentHistoryEntry } from "../../types/account";
import { Button } from "../ui/Button";

const formatTimestamp = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function YourComments({ userId }: { userId: string }) {
  const query = useQuery({
    queryKey: ["comment-history", userId],
    queryFn: ({ signal }) => api<CommentHistoryEntry[]>("/profile/comments", { signal }),
    retry: 1,
  });

  if (query.isPending) return <p role="status">Loading your comments…</p>;
  if (query.isError) return (
    <div role="alert">
      <p>{query.error.message}</p>
      <Button type="button" onClick={() => void query.refetch()} className="mt-3">Try again</Button>
    </div>
  );
  if (!query.data.length) return (
    <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center dark:border-slate-600">
      <p className="text-gray-600 dark:text-slate-300">You haven't commented on any products yet.</p>
      <Link to="/products" className="mt-3 inline-block text-primary underline">Browse products</Link>
    </div>
  );

  return (
    <div
      role="region"
      aria-label="Your product comments"
      tabIndex={0}
      className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <table className="w-full min-w-lg table-fixed text-left text-sm">
        <thead className="bg-gray-50 text-gray-900 dark:bg-slate-800 dark:text-slate-100">
          <tr>
            <th scope="col" className="w-[28%] px-4 py-3 font-semibold">Product</th>
            <th scope="col" className="px-4 py-3 font-semibold">Comment</th>
            <th scope="col" className="w-[28%] px-4 py-3 font-semibold">Date and time</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
          {query.data.map((comment) => (
            <tr key={comment.id} className="align-top">
              <td className="px-4 py-3 font-medium [wrap:anywhere]">
                <Link to={`/products/${encodeURIComponent(comment.productId)}`} className="text-primary underline">
                  {comment.productName}
                </Link>
              </td>
              <td className="whitespace-pre-wrap px-4 py-3 [wrap:anywhere]">{comment.body}</td>
              <td className="px-4 py-3 text-gray-600 dark:text-slate-300">
                <time dateTime={comment.createdAt}>{formatTimestamp.format(new Date(comment.createdAt))}</time>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
