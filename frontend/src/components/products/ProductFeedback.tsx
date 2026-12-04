import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext";
import { useShop } from "../../context/ShopContext";
import { api } from "../../lib/api";
import type { Product, ProductComment, ProductFeedbackData } from "../../types/product";
import { Button } from "../ui/Button";
import { ProductComments } from "./ProductComments";
import { RatingForm } from "./ProductRating";

export function ProductFeedback({ productId }: { productId: string }) {
  const { user, loading } = useAuth();
  const { updateRating } = useShop();
  const client = useQueryClient();
  const path = `/products/${encodeURIComponent(productId)}`;
  const queryKey = ["product-feedback", productId, user?.id ?? "guest"];
  const feedback = useQuery({
    queryKey,
    queryFn: ({ signal }) => api<ProductFeedbackData>(`${path}/feedback`, { signal }),
    enabled: !loading,
    retry: 1,
  });

  async function updateFeedback(update: (current: ProductFeedbackData) => ProductFeedbackData) {
    await client.cancelQueries({ queryKey });
    client.setQueryData<ProductFeedbackData>(queryKey, (current) => current && update(current));
  }

  if (feedback.isPending) return <p role="status" className="mt-6 text-sm">Loading product feedback…</p>;

  return (
    <div className="mt-6 space-y-6">
      {feedback.error && (
        <div className="surface" role="alert">
          <p>{feedback.error.message}</p>
          <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void feedback.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {feedback.data && (
        <>
          <div className="surface">
            <RatingForm rating={feedback.data.myRating} onRate={async (rating) => {
              const product = await api<Product>(`${path}/rating`, { method: "PUT", body: JSON.stringify({ rating }) });
              updateRating(product);
              await updateFeedback((current) => ({ ...current, myRating: rating }));
            }} />
          </div>
          <section className="surface" aria-labelledby="product-comments">
            <h2 id="product-comments" className="section-heading mb-4">Comments</h2>
            <ProductComments comments={feedback.data.comments} actions={{
              isGuest: !user,
              moderationProductId: user?.role === "admin" ? productId : undefined,
              onComment: async (input) => {
                const comment = await api<ProductComment>(`${path}/comments`, { method: "POST", body: JSON.stringify(input) });
                await updateFeedback((current) => current.comments.some(({ id }) => id === comment.id)
                  ? current
                  : { ...current, comments: [...current.comments, comment] });
              },
              onReaction: async (commentId, reaction) => {
                const comment = await api<ProductComment>(`${path}/comments/${encodeURIComponent(commentId)}/reaction`, {
                  method: "PUT", body: JSON.stringify({ reaction }),
                });
                await updateFeedback((current) => ({
                  ...current,
                  comments: current.comments.map((item) => item.id === comment.id ? comment : item),
                }));
              },
            }} />
          </section>
        </>
      )}
    </div>
  );
}
