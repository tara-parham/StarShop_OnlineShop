import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useShop } from "../../context/ShopContext";
import { searchProducts } from "../../utils/searchProducts";
import { Button } from "../ui/Button";

export function NavbarSearch() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const formId = useId();
  const navigate = useNavigate();
  const { products, loading, error } = useShop();
  const trimmed = query.trim();
  const matches = isOpen && trimmed ? searchProducts(products, trimmed) : [];
  const suggestions = matches.slice(0, 5);

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !searchRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [isOpen]);

  function finishSearch() {
    setIsOpen(false);
    setQuery("");
  }

  return (
    <div
      ref={searchRef}
      className="sm:relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setIsOpen(false);
      }}
      onKeyDown={(event) => {
        if (isOpen && event.key === "Escape") {
          setIsOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <Button
        ref={buttonRef}
        type="button"
        variant="icon"
        size="sm"
        onClick={() => setIsOpen((open) => !open)}
        aria-label="Search"
        aria-expanded={isOpen}
        aria-controls={isOpen ? formId : undefined}
      >
        <Search size={20} aria-hidden="true" />
      </Button>
      {isOpen && (
        <form
          id={formId}
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            if (!trimmed) return;
            navigate(`/products?search=${encodeURIComponent(trimmed)}`);
            finishSearch();
          }}
          className="absolute left-4 right-4 top-full z-50 mt-2 max-w-[calc(100vw-2rem)] rounded-2xl border border-gray-200 bg-white p-3 shadow-lg sm:top-12 sm:right-0 sm:left-auto sm:mt-0 sm:w-88 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center gap-2">
            <input
              type="search"
              autoComplete="off"
              aria-label="Search products"
              placeholder="Search products"
              value={query}
              autoFocus
              onChange={(event) => setQuery(event.target.value)}
              className="field-input"
            />
            <Button type="submit" disabled={!trimmed}>Go</Button>
          </div>
          {trimmed && (
            <div className="mt-3 border-t border-gray-100 pt-2 dark:border-slate-800">
              {loading || error || !suggestions.length ? (
                <p role="status" className="px-2 py-1 text-sm text-gray-600 dark:text-slate-300">
                  {loading ? "Loading products…" : error ? "Product suggestions are unavailable." : "No matching products."}
                </p>
              ) : (
                <>
                  <p role="status" className="sr-only">
                    {matches.length} {matches.length === 1 ? "match" : "matches"} found.
                  </p>
                  <ul aria-label="Matching products" className="max-h-64 overflow-y-auto">
                    {suggestions.map((product) => (
                      <li key={product.id}>
                        <Link
                          to={`/products/${encodeURIComponent(product.id)}`}
                          onClick={finishSearch}
                          className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-rose-50 focus-visible:bg-rose-50 dark:hover:bg-slate-800 dark:focus-visible:bg-slate-800"
                        >
                          <img src={product.image} alt="" className="size-9 shrink-0 rounded-md bg-gray-100 object-cover dark:bg-slate-800" />
                          <div className="min-w-0 [wrap:anywhere]">
                            <p className="text-sm font-medium text-gray-900 dark:text-slate-100">{product.name}</p>
                            <p className="text-xs text-gray-600 dark:text-slate-400">{product.brand}</p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
