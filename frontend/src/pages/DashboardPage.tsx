import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../context/AuthContext";
import { Button } from "../components/ui/Button";
import { ProductCard } from "../components/products/ProductCard";
import { useFavorites } from "../context/FavoritesContext";
import { accountSections, accountSectionPath } from "../lib/accountNavigation";
import { api } from "../lib/api";
import { formatPrice } from "../utils/formatPrice";
import type { Order, User, UserInfo } from "../types/account";

export function DashboardPage() {
  const { user, logout, loading, error } = useAuth();
  const [searchParams] = useSearchParams();
  const section = accountSections.find((item) => item.id === searchParams.get("section")) ?? accountSections[0];
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
  }

  if (loading) return <p role="status" className="p-10 text-center">Checking your session…</p>;
  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-bold mb-2">My Account</h1>
      <p className="mb-8 text-gray-600 dark:text-slate-300">Hello, {user.name}</p>
      <div className="grid grid-cols-1 md:grid-cols-[220px_minmax(0,1fr)] gap-8 items-start">
        <aside className="rounded-xl border border-rose-100 bg-rose-50 p-4 dark:border-slate-700 dark:bg-slate-900">
          <nav aria-label="Account sections" className="space-y-2">
            {accountSections.map((item) => (
              <Link
                key={item.id}
                to={accountSectionPath(item.id)}
                aria-current={section.id === item.id ? "page" : undefined}
                className={`block rounded-lg px-4 py-3 font-medium transition-colors ${section.id === item.id ? "bg-primary text-white" : "hover:bg-rose-100 dark:hover:bg-slate-800"}`}
              >
                {item.label}
              </Link>
            ))}
            {user.role === "admin" && <Link to="/admin" className="block rounded-lg px-4 py-3 text-primary hover:underline">Manage store</Link>}
            <button type="button" onClick={() => void handleLogout()} disabled={loggingOut} className="w-full rounded-lg px-4 py-3 text-left font-medium text-primary hover:bg-rose-100 disabled:opacity-60 dark:hover:bg-slate-800 cursor-pointer">
              {loggingOut ? "Signing out…" : "Logout"}
            </button>
          </nav>
          {error && <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>}
        </aside>
        <section aria-labelledby="account-heading" className="min-w-0">
          <h2 id="account-heading" className="text-2xl font-semibold mb-6">{section.label}</h2>
          {section.id === "userInfo" && <UserInfoForm key={user.id} user={user} />}
          {section.id === "orders" && <Orders userId={user.id} />}
          {section.id === "favorites" && <Favorites />}
        </section>
      </div>
    </div>
  );
}

function UserInfoForm({ user }: { user: User }) {
  const { updateUser } = useAuth();
  const [info, setInfo] = useState<UserInfo>({
    name: user.name, email: user.email, address: user.address, city: user.city, zipcode: user.zipcode,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const fields = [
    { name: "name", label: "Full name", autoComplete: "name", maxLength: 100 },
    { name: "email", label: "Email", autoComplete: "email", maxLength: 254 },
    { name: "address", label: "Address", autoComplete: "street-address", maxLength: 300 },
    { name: "city", label: "City", autoComplete: "address-level2", maxLength: 100 },
    { name: "zipcode", label: "Zipcode", autoComplete: "postal-code", maxLength: 20 },
  ] as const;

  async function handleSubmit(event: React.SubmitEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await updateUser(info);
      setSaved(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save your information.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
      <fieldset disabled={saving} className="space-y-4">
        {fields.map((field) => (
          <div key={field.name}>
            <label htmlFor={`profile-${field.name}`} className="mb-1 block text-sm font-medium">{field.label}</label>
            <input
              id={`profile-${field.name}`}
              name={field.name}
              type={field.name === "email" ? "email" : "text"}
              autoComplete={field.autoComplete}
              required={field.name === "name" || field.name === "email"}
              maxLength={field.maxLength}
              value={info[field.name]}
              onChange={(event) => {
                setInfo({ ...info, [field.name]: event.target.value });
                setSaved(false);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 dark:border-slate-600 dark:bg-slate-800"
            />
          </div>
        ))}
        {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
        {saved && <p role="status" className="text-green-700 dark:text-green-400">Your information has been saved.</p>}
        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save information"}</Button>
      </fieldset>
    </form>
  );
}

function Orders({ userId }: { userId: string }) {
  const query = useQuery({
    queryKey: ["orders", userId],
    queryFn: ({ signal }) => api<Order[]>("/orders", { signal }),
    staleTime: 0,
  });

  if (query.isPending) return <p role="status">Loading your orders…</p>;
  if (query.isError) return (
    <div role="alert">
      <p>{query.error.message}</p>
      <Button onClick={() => void query.refetch()} className="mt-3">Try again</Button>
    </div>
  );
  if (!query.data.length) return (
    <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center dark:border-slate-600">
      <p className="text-gray-600 dark:text-slate-300">You haven't placed any orders yet.</p>
      <Link to="/products" className="mt-3 inline-block text-primary underline">Browse products</Link>
    </div>
  );

  return (
    <div className="space-y-6">
      {query.data.map((order) => (
        <article key={order.id} className="rounded-xl border border-gray-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
          <div className="flex flex-wrap justify-between gap-3 border-b border-gray-100 pb-4 dark:border-slate-700">
            <div className="min-w-0">
              <h3 className="font-semibold break-all">Order #{order.id}</h3>
              <time dateTime={order.createdAt} className="text-sm text-gray-500 dark:text-slate-400">{new Date(order.createdAt).toLocaleString()}</time>
            </div>
            <span className="h-fit rounded-full bg-rose-50 px-3 py-1 text-sm text-primary dark:bg-slate-800">Placed</span>
          </div>
          <ul className="divide-y divide-gray-100 dark:divide-slate-700">
            {order.items.map((item) => (
              <li key={item.productId} className="flex items-center gap-4 py-4">
                <img src={item.image} alt="" className="h-14 w-14 shrink-0 rounded-lg bg-gray-50 object-contain" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{item.name}</p>
                  <p className="text-sm text-gray-500 dark:text-slate-400">Qty: {item.quantity} × {formatPrice(item.price)}</p>
                </div>
                <span className="font-medium">{formatPrice(item.price * item.quantity)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">Ship to: {order.shipping.name}, {order.shipping.address}, {order.shipping.city}, {order.shipping.zipcode}</p>
          <p className="mt-4 text-right font-bold text-primary">Total: {formatPrice(order.total)}</p>
        </article>
      ))}
    </div>
  );
}

function Favorites() {
  const { favorites, loading, error, retry } = useFavorites();
  return (
    <>
      {error && <div role="alert" className="mb-4"><p>{error}</p><Button onClick={retry} className="mt-3">Try again</Button></div>}
      {loading ? <p role="status">Loading your favorites…</p> : favorites.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {favorites.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      ) : !error ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center dark:border-slate-600">
          <p className="text-gray-600 dark:text-slate-300">No favorites yet. Tap a heart on any product to save it here.</p>
          <Link to="/products" className="mt-3 inline-block text-primary underline">Browse products</Link>
        </div>
      ) : null}
    </>
  );
}
