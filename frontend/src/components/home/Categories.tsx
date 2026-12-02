import { Link } from "react-router-dom";
import type { Category } from "../../types/product";

const categories: { title: Category; desc: string; icon: string }[] = [
  { title: "Cosmetics", desc: "Signature Beauty & Makeup", icon: "💄" },
  { title: "Skin Care", desc: "Glow Naturally", icon: "✨" },
  { title: "Hair Care", desc: "Strong & Radiant Hair", icon: "🌿" },
  { title: "Self Care", desc: "Wellness & Self-Care", icon: "🌸" },
];

export function Categories() {
  return (
    <section className="store-container py-12 sm:py-16">
      <h2 className="section-heading text-center mb-8">
        Featured Categories
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
        {categories.map((cat) => (
          <Link
            to={`/products?Category=${encodeURIComponent(cat.title)}`}
            className="p-4 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-rose-100 dark:border-slate-800 shadow-sm hover:border-rose-300 dark:hover:border-slate-600 hover:shadow-md transition-all text-center group cursor-pointer"
            key={cat.title}
          >
            <span className="text-3xl sm:text-4xl mb-4 block group-hover:scale-105 transition-transform">
              {cat.icon}
            </span>
            <h3 className="font-semibold text-gray-800 dark:text-slate-100">
              {cat.title}
            </h3>
            <p className="text-sm mt-1 text-gray-500 dark:text-slate-400">
              {cat.desc}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
