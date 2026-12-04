import type { Product } from "../types/product";

export function searchProducts(products: Product[], query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return products;

  return products.filter(({ name, brand, category }) => {
    const searchable = `${name} ${brand} ${category}`.toLowerCase();
    return terms.every((term) => searchable.includes(term));
  });
}
