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
  const orderId = searchParams.get("order");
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
          <h2 id="account-heading" className="text-2xl font-semibold mb-6">{section.id === "orders" && orderId ? "Order details" : section.label}</h2>
          {section.id === "userInfo" && (
            <div key={user.id} className="space-y-6">
              <UserInfoForm user={user} />
              <ChangePasswordForm />
            </div>
          )}
          {section.id === "orders" && (orderId ? <OrderDetails userId={user.id} orderId={orderId} /> : <Orders userId={user.id} />)}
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
  const [editing, setEditing] = useState(false);
  const fields = [
    { name: "name", label: "Full name", autoComplete: "name", maxLength: 100 },
    { name: "email", label: "Email", autoComplete: "email", maxLength: 254 },
    { name: "address", label: "Address", autoComplete: "street-address", maxLength: 300 },
    { name: "city", label: "City", autoComplete: "address-level2", maxLength: 100 },
    { name: "zipcode", label: "Zipcode", autoComplete: "postal-code", maxLength: 20 },
  ] as const;

  async function handleSubmit(event: React.SubmitEvent) {
    event.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await updateUser(info);
      setSaved(true);
      setEditing(false);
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
              value={editing ? info[field.name] : user[field.name]}
              readOnly={!editing || field.name === "email"}
              onChange={(event) => {
                setInfo({ ...info, [field.name]: event.target.value });
                setSaved(false);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 read-only:bg-gray-50 read-only:text-gray-500 dark:border-slate-600 dark:bg-slate-800 dark:read-only:bg-slate-950 dark:read-only:text-slate-400"
            />
            {field.name === "email" && <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">Your email address cannot be changed.</p>}
          </div>
        ))}
        {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
        {saved && <p role="status" className="text-green-700 dark:text-green-400">Your information has been saved.</p>}
        {editing ? (
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save information"}</Button>
            <Button type="button" variant="outline" onClick={() => {
              setEditing(false);
              setError("");
            }}>Cancel</Button>
          </div>
        ) : (
          <Button type="button" onClick={() => {
            setInfo({ name: user.name, email: user.email, address: user.address, city: user.city, zipcode: user.zipcode });
            setSaved(false);
            setError("");
            setEditing(true);
          }}>Edit Info</Button>
        )}
      </fieldset>
    </form>
  );
}

function ChangePasswordForm() {
  const [editing, setEditing] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function handleSubmit(event: React.SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      await api("/profile/password", {
        method: "PUT", body: JSON.stringify({ oldPassword, newPassword }),
      });
      setOldPassword("");
      setNewPassword("");
      setEditing(false);
      setSaved(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to change your password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
      <h3 className="mb-4 text-lg font-semibold">Password</h3>
      {saved && <p role="status" className="mb-4 text-green-700 dark:text-green-400">Your password has been changed.</p>}
      {editing ? (
        <form onSubmit={handleSubmit}>
          <fieldset disabled={saving} className="space-y-4">
            <div>
              <label htmlFor="old-password" className="mb-1 block text-sm font-medium">Current password</label>
              <input id="old-password" name="oldPassword" type="password" autoComplete="current-password" required maxLength={128} value={oldPassword} onChange={(event) => setOldPassword(event.target.value)} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 dark:border-slate-600 dark:bg-slate-800" />
            </div>
            <div>
              <label htmlFor="new-password" className="mb-1 block text-sm font-medium">New password</label>
              <input id="new-password" name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} value={newPassword} onChange={(event) => setNewPassword(event.target.value)} aria-describedby="new-password-help" className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/40 dark:border-slate-600 dark:bg-slate-800" />
              <p id="new-password-help" className="mt-1 text-sm text-gray-500 dark:text-slate-400">Use 8–128 characters.</p>
            </div>
            {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save password"}</Button>
              <Button type="button" variant="outline" onClick={() => {
                setEditing(false);
                setOldPassword("");
                setNewPassword("");
                setError("");
              }}>Cancel</Button>
            </div>
          </fieldset>
        </form>
      ) : (
        <Button type="button" variant="outline" onClick={() => {
          setSaved(false);
          setEditing(true);
        }}>Change password</Button>
      )}
    </div>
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
        <Link
          key={order.id}
          to={`${accountSectionPath("orders")}&order=${encodeURIComponent(order.id)}`}
          className="block rounded-xl border border-gray-200 bg-white p-5 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-slate-700 dark:bg-slate-900 dark:hover:border-primary"
        >
          <div className="flex flex-wrap justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-semibold break-all">Order #{order.id}</h3>
              <time dateTime={order.createdAt} className="text-sm text-gray-500 dark:text-slate-400">{new Date(order.createdAt).toLocaleString()}</time>
            </div>
            <span className="h-fit rounded-full bg-rose-50 px-3 py-1 text-sm text-primary dark:bg-slate-800">Placed</span>
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-3">
            <span className="text-sm text-gray-600 dark:text-slate-300">{order.items.reduce((total, item) => total + item.quantity, 0)} items</span>
            <span className="font-bold text-primary">Total: {formatPrice(order.total)}</span>
          </div>
          <span className="mt-3 inline-block text-sm text-primary underline">View order details</span>
        </Link>
      ))}
    </div>
  );
}

function OrderDetails({ userId, orderId }: { userId: string; orderId: string }) {
  const query = useQuery({
    queryKey: ["orders", userId, orderId],
    queryFn: ({ signal }) => api<Order>(`/orders/${encodeURIComponent(orderId)}`, { signal }),
    retry: 1,
  });
  const order = query.data;

  return (
    <div>
      <Link to={accountSectionPath("orders")} className="mb-6 inline-block text-primary underline">Back to orders</Link>
      {query.isPending ? <p role="status">Loading order details…</p> : query.isError ? (
        <div role="alert">
          <p>{query.error.message}</p>
          <Button onClick={() => void query.refetch()} className="mt-3">Try again</Button>
        </div>
      ) : order ? (
        <article className="rounded-xl border border-gray-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900">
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
          <div className="mt-4 border-t border-gray-100 pt-4 text-sm dark:border-slate-700">
            <h4 className="mb-2 font-semibold">Shipping information</h4>
            <p>{order.shipping.name}</p>
            <p>{order.shipping.email}</p>
            <p>{order.shipping.address}</p>
            <p>{order.shipping.city}, {order.shipping.zipcode}</p>
          </div>
          <p className="mt-4 text-right font-bold text-primary">Total: {formatPrice(order.total)}</p>
        </article>
      ) : null}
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
