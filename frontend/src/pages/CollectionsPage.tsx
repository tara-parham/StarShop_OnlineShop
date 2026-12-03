import { ProductCard } from "../components/products/ProductCard";
import { CatalogStatus, useShop } from "../context/ShopContext";

const collections = [
  {
    id: "new-products",
    title: "New Products",
    flag: "newProduct",
    empty: "No new products yet.",
  },
  {
    id: "popular-products",
    title: "Popular Products",
    flag: "popularProduct",
    empty: "No popular products yet.",
  },
] as const;

export function CollectionsPage() {
  const { products, loading, error } = useShop();

  return (
    <div className="store-container py-8 sm:py-12">
      <h1 className="page-heading mb-8">Collections</h1>
      {loading || error ? (
        <CatalogStatus />
      ) : (
        <div className="space-y-10">
          {collections.map(({ id, title, flag, empty }) => {
            const matchingProducts = products.filter((product) => product[flag]);
            return (
              <section key={id} aria-labelledby={id}>
                <h2 id={id} className="mb-4 text-xl font-semibold sm:text-2xl">
                  {title}
                </h2>
                {matchingProducts.length ? (
                  <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
                    {matchingProducts.map((product) => (
                      <ProductCard key={product.id} product={product} />
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-600 dark:text-slate-300">{empty}</p>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
