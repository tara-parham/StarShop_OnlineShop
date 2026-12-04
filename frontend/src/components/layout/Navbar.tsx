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
  const { user, loading: authLoading, logout, error: authError } = useAuth();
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
      <div className="store-container max-sm:px-3">
        <div className="flex items-center justify-between gap-2 h-18 lg:h-20">
          <div className="flex shrink-0 items-center">
            <Link
              to="/"
              aria-label={settings?.storeName || "StarShop"}
              className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl sm:h-16 sm:w-16"
            >
              <img
                src={logoImg}
                alt=""
                className="h-24 w-24 max-w-none shrink-0 object-contain sm:h-32 sm:w-32"
              />
            </Link>
          </div>

          <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
            {catogories.map((cat) => (
              <Link
                to={`/products?Category=${cat}`}
                key={cat}
                className="py-3 text-sm font-medium text-gray-600 dark:text-slate-300 hover:text-primary transition-colors"
              >
                {cat}
              </Link>
            ))}
          </nav>

          <div className="flex min-w-0 items-center gap-0.5 sm:gap-2">
            <Button
              variant="icon"
              size="sm"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
            </Button>
            <Link
              to="/cart"
              aria-label={`Shopping cart, ${totalCount} items`}
              className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-gray-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-slate-800 hover:text-primary transition-colors cursor-pointer"
            >
              <ShoppingBag size={20} />
              <span className="absolute top-0 right-0 bg-primary dark:bg-rose-600 text-white text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center font-bold tabular-nums">
                {totalCount}
              </span>
            </Link>
            <div className="sm:relative">
              <Button
                variant="icon"
                size="sm"
                onClick={() => setShowSearch(!showSearch)}
                aria-label="Search"
              >
                <Search size={20} />
              </Button>

              {showSearch && (
                <form
                  onSubmit={handleSearchSubmit}
                  className="absolute left-4 right-4 top-full mt-2 sm:left-auto sm:right-0 sm:top-12 sm:mt-0 z-50 bg-white dark:bg-slate-900 shadow-lg rounded-2xl p-3 border border-gray-200 dark:border-slate-800 flex items-center gap-2 sm:w-80 max-w-[calc(100vw-2rem)]"
                >
                  <input
                    type="text"
                    placeholder="Search Products"
                    value={searchQuery}
                    autoFocus
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="field-input"
                  />
                  <Button>Go</Button>
                </form>
              )}
            </div>

            <div className="flex w-22 shrink-0 items-center justify-end min-[380px]:w-32 sm:w-36">
              {authLoading ? (
                <div data-account-placeholder aria-hidden="true" className="flex h-11 w-full items-center justify-end px-2">
                  <span className="h-4 w-full max-w-24 rounded-full bg-gray-200 dark:bg-slate-700" />
                </div>
              ) : user ? (
                <div
                  ref={accountRef}
                  className="relative w-full min-w-0"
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
                    className="flex min-h-10 w-full items-center justify-end gap-1 rounded-xl px-1 sm:px-3 py-2 text-xs sm:text-sm text-primary font-semibold cursor-pointer hover:bg-rose-50 dark:hover:bg-slate-800"
                  >
                    <span className="min-w-0 truncate">Hello, {user.name}</span>
                    <ChevronDown size={16} className="shrink-0" aria-hidden="true" />
                  </button>
                  {accountOpen && (
                    <div id="account-dropdown" className="absolute right-0 top-full mt-3 w-56 rounded-2xl border border-gray-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                      <nav aria-label="Account" className="space-y-1">
                        {accountSections(user.role).map((section) => (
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
                  className="action-link px-3 sm:px-5"
                >
                  Sign in
                </Link>
              )}
            </div>

            <Button
              variant="icon"
              onClick={() => setIsOpen(!isOpen)}
              size="sm"
              className="lg:hidden"
              aria-label="Toggle menu"
              aria-expanded={isOpen}
            >
              {isOpen ? <X size={22} /> : <Menu size={22} />}
            </Button>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="lg:hidden border-t border-rose-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 pt-3 pb-4 grid grid-cols-2 gap-2">
          {catogories.map((cat) => (
            <Link
              to={`/products?Category=${encodeURIComponent(cat)}`}
              onClick={() => setIsOpen(!isOpen)}
              key={cat}
              className="block rounded-xl px-3 py-3 text-sm font-medium text-gray-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-slate-800 hover:text-primary"
            >
              {cat}
            </Link>
          ))}
        </div>
      )}
    </header>
  );
}
