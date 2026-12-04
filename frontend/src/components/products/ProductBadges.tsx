import type { Product } from "../../types/product";

export function ProductBadges({ product }: { product: Product }) {
  const highyRated = product.rating > 4;
  if (!product.newProduct && !product.popularProduct && !highyRated) return null;

  return (
    <div className="pointer-events-none absolute right-2 top-2 flex flex-col items-end gap-1 sm:right-3 sm:top-3">
      {product.newProduct && (
        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
          New
        </span>
      )}
      {product.popularProduct && (
        <span className="rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-900 dark:bg-violet-950 dark:text-violet-100">
          Popular
        </span>
      )}
      {highyRated && (
        <span className="rounded-full bg-pink-100 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:bg-pink-600 dark:text-pink-100">
          Highly Rated
        </span>
      )}
    </div>
  );
}
