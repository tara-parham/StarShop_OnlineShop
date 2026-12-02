import { useTheme } from "../../context/ThemeContext";
import { useShop } from "../../context/ShopContext";
import { useEffect, useRef, useState } from "react";
import type { Category } from "../../types/product";
import { ShoppingBag, Search, Menu, X, Sun, Moon, ChevronDown } from "lucide-react";
import { Button } from "../ui/Button";
import logoImg from "../../assets/images/logo.png";
import { useCart } from "../../context/CartContext";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { accountSections, accountSectionPath } from "../../lib/accountNavigation";

const catogories: Category[] = [
  "Cosmetics",
  "Skin Care",
  "Hair Care",
  "Self Care",
];

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [accountOpen, setAccountOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const { totalCount } = useCart();
  const { user, logout, error: authError } = useAuth();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { settings } = useShop();

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
  }

  function handleSearchSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setShowSearch(false);
      setSearchQuery("");
    }
  }
  return (
    <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/90 backdrop-blur-md border-b border-rose-100 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center gap-2">
            <Link
              to="/"
              aria-label={settings?.storeName || "StarShop"}
              className="flex items-center gap-2"
            >
              <img
                src={logoImg}
                alt=""
                className="h-19 w-auto object-contain p-1 transition-transform duration-300 hover:scale-110"
              />
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-6">
            {catogories.map((cat) => (
              <Link
                to={`/products?Category=${cat}`}
                key={cat}
                className="text-sm font-medium text-gray-600 dark:text-slate-300 hover:text-primary transition-colors"
              >
                {cat}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 sm:gap-3">
            <Button
              variant="icon"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </Button>
            <Link
              to="/cart"
              className="relative p-2 text-gray-600 dark:text-slate-300 hover:text-primary transition-colors cursor-pointer"
            >
              <ShoppingBag size={20} />
              <span className="absolute top-1 right-1 bg-primary text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                {totalCount}
              </span>
            </Link>
            <div className="relative">
              <Button
                variant="icon"
                size="lg"
                onClick={() => setShowSearch(!showSearch)}
                aria-label="Search"
              >
                <Search size={20} />
              </Button>

              {showSearch && (
                <form
                  onSubmit={handleSearchSubmit}
                  className="absolute right-0 top-12 z-50 bg-white dark:bg-slate-900 shadow-xl rounded-xl p-2 border border-rose-100 dark:border-slate-800 flex items-center gap-2 w-72"
                >
                  <input
                    type="text"
                    placeholder="Search Products"
                    value={searchQuery}
                    autoFocus
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full px-3 py-1.5 text-sm bg-rose-50/80 dark:bg-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                  <Button>Go</Button>
                </form>
              )}
            </div>

            {user ? (
              <div
                ref={accountRef}
                className="relative min-w-0"
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setAccountOpen(false);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setAccountOpen(false);
                    accountButtonRef.current?.focus();
                  }
                }}
              >
                <button
                  ref={accountButtonRef}
                  type="button"
                  onClick={() => setAccountOpen(!accountOpen)}
                  aria-expanded={accountOpen}
                  aria-controls="account-dropdown"
                  className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs sm:text-sm text-primary font-medium cursor-pointer hover:bg-rose-50 dark:hover:bg-slate-800"
                >
                  <span className="max-w-24 sm:max-w-40 truncate">Hello, {user.name}</span>
                  <ChevronDown size={16} aria-hidden="true" />
                </button>
                {accountOpen && (
                  <div id="account-dropdown" className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-rose-100 bg-white p-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <nav aria-label="Account" className="space-y-1">
                      {accountSections.map((section) => (
                        <Link key={section.id} to={accountSectionPath(section.id)} onClick={() => setAccountOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-rose-50 dark:hover:bg-slate-800">
                          {section.label}
                        </Link>
                      ))}
                      {user.role === "admin" && <Link to="/admin" onClick={() => setAccountOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-rose-50 dark:hover:bg-slate-800">Manage store</Link>}
                      <button type="button" onClick={() => void handleLogout()} disabled={loggingOut} className="w-full rounded-lg px-3 py-2 text-left text-sm text-primary hover:bg-rose-50 disabled:opacity-60 dark:hover:bg-slate-800 cursor-pointer">
                        {loggingOut ? "Signing out…" : "Logout"}
                      </button>
                    </nav>
                    {authError && <p role="alert" className="p-3 text-sm text-red-600 dark:text-red-400">{authError}</p>}
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-primary dark:bg-rose-600 hover:bg-primaryHover transition-colors rounded-xl shadow-sm cursor-pointer"
              >
                Sign in
              </Link>
            )}

            <Button
              variant="icon"
              onClick={() => setIsOpen(!isOpen)}
              className="md:hidden p-2"
              aria-label="Toggle menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={22} /> : <Menu size={22} />}
            </Button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="md:hidden border-t border-rose-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-2 pb-4 space-y-2">
          {catogories.map((cat) => (
            <Link
              to={`/products?Category=${encodeURIComponent(cat)}`}
              onClick={() => setIsOpen(!isOpen)}
              key={cat}
              className="block py-2 text-sm font-medium text-gray-700 dark:text-slate-200 hover:text-primary"
            >
              {cat}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
