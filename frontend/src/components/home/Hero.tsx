import { useNavigate } from "react-router-dom";
import { useShop } from "../../context/ShopContext";
import { Button } from "../ui/Button";
import heroImg from "../../assets/images/Hero.png";

export default function Hero() {
  const navigate = useNavigate();
  const { settings, loading } = useShop();
  return (
    <section aria-busy={loading} className="relative overflow-hidden border-b border-rose-100 bg-linear-to-r from-rose-50 dark:from-slate-950 via-purple-50 dark:via-slate-900 to-pink-50 dark:to-rose-950 py-12 sm:py-16 lg:py-24 dark:border-slate-800">
      <div className="store-container">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16 items-center">
          <div className="space-y-6 text-center md:text-left">
            <div className="flex min-h-10 items-start justify-center sm:min-h-6 md:min-h-10 md:justify-start lg:min-h-6">
              {!loading && (
                <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold leading-4 tracking-wider text-primary uppercase dark:bg-rose-950">
                  {settings?.announcement || "Your daily beauty ritual ✨"}
                </span>
              )}
            </div>
            <h1 className="text-4xl font-bold leading-[1.15] tracking-tight text-balance text-gray-900 lg:text-6xl dark:text-slate-100">
              <span className={loading ? "invisible" : undefined}>
                {settings?.heroTitle || "Natural Glow"}
              </span>{" "}<br />
              <span className="text-transparent bg-clip-text bg-linear-to-r from-primary to-purple-600">
                Your Unique Beauty
              </span>
            </h1>
            <p className="min-h-[3lh] text-base leading-relaxed text-gray-600 dark:text-slate-300 max-w-lg mx-auto sm:min-h-[2lh] md:mx-0 md:min-h-[3lh] lg:min-h-[2lh] lg:text-lg">
              {!loading && (settings?.heroDescription ||
                "Find your next favorite beauty essential.")}
            </p>

            <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3 justify-center md:items-start md:justify-start">
              <Button size="lg" onClick={() => navigate("/products")}>
                Shop Now
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate("/products?sort=price-asc")}
              >
                Explore the Collection
              </Button>
            </div>
          </div>

          <div className="relative flex justify-center">
            <div className="aspect-square w-full max-w-64 sm:max-w-80 lg:max-w-96 rounded-3xl bg-linear-to-tr from-primary to-purple-500 shadow-xl rotate-2 p-2 hover:rotate-0 transition-transform duration-300">
              <img
                src={heroImg}
                alt="Cosmetics Hero"
                className="w-full h-full object-cover rounded-2xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
