import Link from "next/link";
import { getCartState } from "@/lib/cart";
import { getSiteSettings } from "@/lib/store";

export default async function CartPage() {
  const [{ cart }, settings] = await Promise.all([getCartState(), getSiteSettings()]);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
      <div className="card rounded-3xl p-6">
        <h1 className="text-3xl font-semibold text-slate-950">Your cart</h1>
        <div className="mt-6 space-y-4">
          {cart.length === 0 ? (
            <p className="text-slate-500">Cart is empty. Browse products to add items.</p>
          ) : (
            cart.map((item) => (
              <div key={item.slug} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="font-semibold text-slate-950">{item.name}</p>
                  <p className="text-sm text-slate-500">Qty {item.quantity}</p>
                </div>
                <p className="font-semibold text-slate-950">
                  {settings.store.currencySymbol}
                  {(item.price * item.quantity).toFixed(2)}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="card rounded-3xl p-6">
        <h2 className="text-xl font-semibold text-slate-950">Summary</h2>
        <div className="mt-4 space-y-3 text-sm text-slate-600">
          <div className="flex justify-between"><span>Subtotal</span><span>{settings.store.currencySymbol}{total.toFixed(2)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>Free</span></div>
          <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-semibold text-slate-950"><span>Total</span><span>{settings.store.currencySymbol}{total.toFixed(2)}</span></div>
        </div>
        <Link href="/checkout" className="btn-primary mt-6 block px-4 py-3 text-center">
          Proceed to checkout
        </Link>
      </div>
    </div>
  );
}
