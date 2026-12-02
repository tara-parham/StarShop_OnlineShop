import { formatPrice } from "../../utils/formatPrice";

interface FilterProps {
  categories: string[];
  selectedCategory: string;
  onSelectedCategory: (cat: string) => void;
  maxPrice: number;
  priceLimit: number;
  onPriceChange: (price: number) => void;
}

export function ProductsFilter({
  categories,
  selectedCategory,
  onSelectedCategory,
  maxPrice,
  priceLimit,
  onPriceChange,
}: FilterProps) {
  return (
    <aside className="surface w-full lg:sticky lg:top-28 lg:w-60 lg:shrink-0 space-y-5">
      <h3 className="font-semibold text-gray-800 dark:text-slate-100 text-lg border-b border-gray-100 dark:border-slate-800 pb-3">
        Filters 🛍️
      </h3>
      <div>
        <label className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-2">
          Category
        </label>
        <div className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
          {["All", ...categories].map((cat) => (
            <label
              key={cat}
              className="flex min-h-10 items-center gap-2 rounded-lg px-2 py-2 cursor-pointer text-sm text-gray-600 dark:text-slate-300 hover:bg-rose-50 hover:text-primary dark:hover:bg-slate-800 has-checked:bg-rose-50 has-checked:text-primary dark:has-checked:bg-slate-800"
            >
              <input
                type="radio"
                name="category"
                value={cat}
                checked={selectedCategory === cat}
                onChange={() => onSelectedCategory(cat)}
                className="accent-primary"
              />{" "}
              {cat}
            </label>
          ))}
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-2 text-sm">
          <span className="font-semibold text-gray-700 dark:text-slate-200">
            Maximum price:
          </span>
          <span className="text-primary font-bold">
            {formatPrice(maxPrice)}
          </span>
        </div>
        <input
          type="range"
          aria-label="Maximum product price"
          min="0"
          max={priceLimit}
          step="1"
          value={maxPrice}
          onChange={(e) => onPriceChange(Number(e.target.value))}
          className="w-full accent-primary cursor-pointer"
        />
      </div>
    </aside>
  );
}
