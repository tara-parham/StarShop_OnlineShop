import { useState } from "react";
import { useCart } from "../context/CartContext";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { Button } from "../components/ui/Button";
import { formatPrice } from "../utils/formatPrice";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { useQueryClient } from "@tanstack/react-query";
import type { Order, User } from "../types/account";

export function CheckoutPage() {
  const { user, loading } = useAuth();
  if (loading) return <p role="status" className="p-10 text-center">Checking your session…</p>;
  if (!user) return (
    <div className="max-w-xl mx-auto px-4 py-16 text-center">
      <h1 className="text-2xl font-bold mb-4">Sign in to place your order</h1>
      <p className="mb-6 text-gray-600 dark:text-slate-300">Your cart will be waiting when you return.</p>
      <Link to="/login?redirect=checkout" className="text-primary underline">Sign in or create an account</Link>
    </div>
  );
  return <CheckoutForm key={user.id} user={user} />;
}

function CheckoutForm({ user }: { user: User }) {
  const { cart, totalPrice, clearCart } = useCart();
  const queryClient = useQueryClient();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    fullname: user.name,
    email: user.email,
    city: user.city,
    address: user.address,
    zipcode: user.zipcode,
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await api<Order>("/orders", {
        method: "POST",
        body: JSON.stringify({
          shipping: {
            name: formData.fullname, email: formData.email,
            address: formData.address, city: formData.city, zipcode: formData.zipcode,
          },
          items: cart.map((item) => ({ productId: item.id, quantity: item.quantity })),
        }),
      });
      void queryClient.invalidateQueries({ queryKey: ["orders", user.id] });
      clearCart();
      setIsSubmitted(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to place your order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (cart.length === 0 && !isSubmitted) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <h2 className="font-bold text-2xl text-gray-800 dark:text-slate-100 mb-4">
          Your cart is empty
        </h2>
        <p className="text-gray-600 dark:text-slate-300 mb-6">
          Add some products before checking out
        </p>
        <Link
          to="/products"
          className="action-link"
        >
          Browse Products
        </Link>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="w-16 h-16 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto mb-4">
          <Check size={32} strokeWidth={2.5} />
        </div>
        <h2 className="text-3xl font-bold mb-2 text-gray-700 dark:text-slate-200">
          Order placed
        </h2>
        <p className="text-gray-500 dark:text-slate-400 mb-6 mt-4">
          Thank you,{" "}
          <span className="font-semibold text-primary">
            {formData.fullname}
          </span>
          . Your order has been saved to your account. No payment has been taken.
        </p>
        <Link to="/dashboard?section=orders" className="block mb-6 text-primary underline">View your orders</Link>
        <Link
          className="action-link"
          to="/products"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="store-container py-8 sm:py-12">
      <h1 className="page-heading mb-8">
        Checkout
      </h1>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-start gap-6 lg:gap-8">
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="surface space-y-5"
        >
          <h2 className="section-heading mb-6">
            Shipping Information
          </h2>
          <div>
            <label htmlFor="shipping-name" className="field-label">
              Full Name
            </label>
            <input
              required
              type="text"
              name="fullname"
              id="shipping-name"
              value={formData.fullname}
              onChange={handleChange}
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="shipping-email" className="field-label">
              Email
            </label>
            <input
              required
              type="email"
              name="email"
              id="shipping-email"
              value={formData.email}
              onChange={handleChange}
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="shipping-address" className="field-label">
              Address
            </label>
            <input
              required
              type="text"
              name="address"
              id="shipping-address"
              value={formData.address}
              onChange={handleChange}
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="shipping-city" className="field-label">
              City
            </label>
            <input
              required
              type="text"
              name="city"
              id="shipping-city"
              value={formData.city}
              onChange={handleChange}
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="shipping-zipcode" className="field-label">
              Zipcode
            </label>
            <input
              required
              type="text"
              name="zipcode"
              id="shipping-zipcode"
              value={formData.zipcode}
              onChange={handleChange}
              className="field-input"
            />
          </div>

          {error && <p role="alert" className="text-red-600 dark:text-red-400">{error}</p>}
          <Button type="submit" disabled={submitting} size="lg" className="w-full mt-2">
            {submitting ? "Placing order…" : `Place order ${formatPrice(totalPrice)}`}
          </Button>
        </form>

        <div className="surface space-y-5 lg:sticky lg:top-28">
          <h2 className="section-heading">
            Order Summary
          </h2>
          <div className="divide-y divide-gray-100 dark:divide-slate-800 max-h-80 overflow-y-auto pr-2">
            {cart.map((item) => (
              <div
                key={item.id}
                className="py-4 flex justify-between items-center gap-4 text-sm"
              >
                <div className="min-w-0 [overflow-wrap:anywhere]">
                  <p className="font-medium text-gray-800 dark:text-slate-100">
                    {item.name}
                  </p>
                  <p className="text-gray-600 dark:text-slate-300">
                    Qty: {item.quantity} × {formatPrice(item.price)}
                  </p>
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-gray-700 dark:text-slate-200">
                  {formatPrice(item.quantity * item.price)}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-200 dark:border-slate-700 pt-5 flex justify-between items-center text-base font-semibold text-gray-900 dark:text-slate-100">
            <span>Total:</span>
            <span className="price text-2xl">{formatPrice(totalPrice)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
