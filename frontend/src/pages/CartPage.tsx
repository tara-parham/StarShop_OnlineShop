import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { ShoppingBag, Trash2 } from "lucide-react";
import { Button } from "../components/ui/Button";
import { formatPrice } from "../utils/formatPrice";

export function CartPage() {
  const { cart, removeFromCart, totalPrice, updateQuantity } = useCart();
  const shippingPrice = totalPrice > 100 || totalPrice === 0 ? 0 : 15;
  const taxPrice = totalPrice * 0.08;
  const finalPrice = totalPrice + shippingPrice + taxPrice;

  if (cart.length === 0) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center">
        <div className="w-24 h-24 bg-rose-700 rounded-full flex items-center justify-center mb-6 text-slate-200">
          <ShoppingBag size={40} strokeWidth={1.5} />
        </div>
        <h2 className="text-2xl text-slate-900 dark:text-slate-100 font-bold mb-2">
          Your Cart is Empty
        </h2>
        <p className="text-slate-500 dark:text-slate-400 max-w-lg mb-8">
          Looks like you haven't added anything to your cart yet. Explore our
          products and find something you like!
        </p>
        <Link
          to="/products"
          className="action-link"
        >
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="store-container py-8 sm:py-12">
      <h1 className="page-heading mb-8">
        Shopping Cart
      </h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => (
            <div
              key={item.id}
              className="surface flex flex-col xl:flex-row xl:items-center gap-5 justify-between"
            >
              <div className="flex min-w-0 items-center w-full xl:flex-1 gap-4">
                <img
                  src={item.image}
                  alt={item.name}
                  className="w-20 h-20 shrink-0 object-cover rounded-xl border border-gray-100 dark:border-slate-800"
                />
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-800 dark:text-white [overflow-wrap:anywhere]">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatPrice(item.price)} each
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between w-full xl:w-auto gap-3">
                <div className="flex items-center gap-1 rounded-xl border border-gray-200 p-1 dark:border-slate-700">
                  <Button onClick={() => updateQuantity(item.id, 1)} variant="icon" size="sm" aria-label={`Increase quantity of ${item.name}`}>
                    +
                  </Button>
                  <span className="min-w-6 text-center font-semibold text-sm tabular-nums">
                    {item.quantity}
                  </span>
                  <Button onClick={() => updateQuantity(item.id, -1)} variant="icon" size="sm" aria-label={`Decrease quantity of ${item.name}`}>
                    -
                  </Button>
                </div>

                <div className="text-right">
                  <p className="price whitespace-nowrap text-lg">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>

                <Button onClick={() => removeFromCart(item.id)} variant="icon" size="sm" aria-label={`Remove ${item.name} from cart`}>
                  <Trash2 size={20} strokeWidth={2} />
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-4">
          <div className="surface lg:sticky lg:top-28">
            <h2 className="section-heading mb-6">
              Order Summary
            </h2>
            <div className="text-sm space-y-4 text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-slate-800 dark:text-rose-50">
                  {formatPrice(totalPrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span
                  className={`font-semibold ${shippingPrice === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-slate-800 dark:text-rose-50"}  `}
                >
                  {shippingPrice === 0 ? "Free" : formatPrice(shippingPrice)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Tax (8%)</span>
                <span className="font-semibold text-slate-800  dark:text-rose-50">
                  {formatPrice(taxPrice)}
                </span>
              </div>
              <div className="border-t border-gray-200 dark:border-slate-700 pt-5 flex justify-between items-center text-base font-bold">
                <span>Total</span>
                <span className="price text-2xl">
                  {formatPrice(finalPrice)}
                </span>
              </div>
            </div>
            <div className="mt-6 text-center flex flex-col gap-3">
              <Link
                to="/checkout"
                className="action-link w-full"
              >
                Proceed to Checkout
              </Link>
              <Link
                className="action-link-outline w-full"
                to="/products"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
