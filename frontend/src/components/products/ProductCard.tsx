import { Link } from "react-router-dom";
import type { Product } from "../../types/product";
import { Button } from "../ui/Button";
import { useCart } from "../../context/CartContext";
import { formatPrice } from "../../utils/formatPrice";
import { FavoriteButton } from "./FavoriteButton";
import { ProductBadges } from "./ProductBadges";

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { addToCart } = useCart();
  return (
    <div className="group flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow duration-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
      <div className="aspect-square relative overflow-hidden bg-gray-100 dark:bg-slate-800">
        <Link to={`/products/${product.id}`} className="block h-full w-full">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <FavoriteButton product={product} className="absolute left-3 top-3" />
        <ProductBadges product={product} />
        <span className="absolute right-2 bottom-2 max-w-[calc(100%-1rem)] rounded-full bg-amber-100 dark:bg-amber-950/90 px-2.5 py-1 text-xs font-medium text-amber-900 dark:text-amber-200 backdrop-blur-md sm:right-3 sm:bottom-3">
          {product.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-5">
        <h3 className="min-h-12 text-sm font-semibold leading-6 text-gray-800 [overflow-wrap:anywhere] sm:text-base dark:text-slate-100">
          {product.name}
        </h3>
        <p className="mt-1 text-xs text-gray-500 sm:text-sm dark:text-slate-400">
          {product.brand}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-4">
          <span className="price text-lg sm:text-xl">
            {formatPrice(product.price)}
          </span>
          <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
            {product.rating > 0 ? `★ ${product.rating}` : "Unrated"}
          </span>
        </div>

        <div className="mt-4">
          <Button
            onClick={() => addToCart(product)}
            className="w-full"
            disabled={!product.inStock}
            size="sm"
          >
            {product.inStock ? "Add to Cart" : "Out of Stock"}
          </Button>
        </div>
      </div>
    </div>
  );
}
