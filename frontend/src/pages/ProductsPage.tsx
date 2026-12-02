import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useShop, CatalogStatus } from "../context/ShopContext";
import { ProductsFilter } from "../components/products/ProductFilters";
import { ProductCard } from "../components/products/ProductCard";

export function ProductsPage() {
  const { products, loading, error } = useShop();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedCategory = searchParams.get("Category") || "All";
  const searchQuery = searchParams.get("search") || "";
  const [priceFilter, setMaxPrice] = useState<number | null>(null);
  const priceLimit = Math.max(100, ...products.map((p) => Math.ceil(p.price)));
  const maxPrice = Math.min(priceFilter ?? priceLimit, priceLimit);
  type Sort = "default-order" | "price-asc" | "price-desc";
  const rawSort = searchParams.get("sort");
  const sortBy: Sort =
    rawSort === "price-asc" || rawSort === "price-desc"
      ? rawSort
      : "default-order";
  function setFilter(key: string, value: string) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    });
  }
  const categories = Array.from(new Set(products.map((p) => p.category)));

  const filteredProducts = useMemo(() => {
    return products
      .filter((product) => {
        const matchesCategory =
          selectedCategory === "All" || selectedCategory === product.category;
        const matchesPrice = product.price <= maxPrice;
        const matchesSearch = (product.name + " " + product.brand)
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
        return matchesCategory && matchesPrice && matchesSearch;
      })
      .sort((firstProduct, secondProduct) => {
        if (sortBy === "price-asc")
          return firstProduct.price - secondProduct.price;
        if (sortBy === "price-desc")
          return secondProduct.price - firstProduct.price;
        return 0;
      });
  }, [products, selectedCategory, maxPrice, searchQuery, sortBy]);

  return (
    <div className="store-container py-8 sm:py-12">
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="page-heading">Our collection</h1>
        <div className="w-full sm:max-w-sm">
          <label htmlFor="product-search" className="field-label">
            Search products
          </label>
          <input
            id="product-search"
            type="text"
            placeholder="Product Search..."
            value={searchQuery}
            onChange={(e) => setFilter("search", e.target.value)}
            className="field-input"
          />
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
        <ProductsFilter
          categories={categories}
          maxPrice={maxPrice}
          priceLimit={priceLimit}
          onPriceChange={setMaxPrice}
          onSelectedCategory={(value) => setFilter("Category", value)}
          selectedCategory={selectedCategory}
        />
        <div className="w-full min-w-0 flex-1">
          <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
            <span className="text-sm font-semibold text-gray-600 dark:text-slate-300">
              Showing {filteredProducts.length} products
            </span>
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setFilter("sort", e.target.value)}
              className="field-input w-auto text-sm"
            >
              <option value="default-order">Default Order</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price High to Low</option>
            </select>
          </div>
          {loading || error ? (
            <CatalogStatus />
          ) : filteredProducts.length === 0 ? (
            <div className="text-center py-16 text-gray-500 dark:text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-dashed">
              No products found with these specifications! 🧐
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
