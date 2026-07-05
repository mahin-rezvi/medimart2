"use client";

import { useState } from "react";
import Image from "next/image";
import { placeOrder } from "./actions";
import type { CartItem } from "@/lib/cart";
import type { SiteSettings, Product } from "@/lib/store";

type CheckoutClientProps = {
  cart: CartItem[];
  settings: SiteSettings;
  products: Product[];
};

export default function CheckoutClient({ cart, settings, products }: CheckoutClientProps) {
  const [shippingMethod, setShippingMethod] = useState<"inside_dhaka" | "outside_dhaka">("inside_dhaka");

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shippingCost = shippingMethod === "inside_dhaka" ? 80 : 130;
  const total = subtotal + shippingCost;

  return (
    <div className="flex flex-col-reverse lg:flex-row min-h-[80vh] bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200">
      {/* Left Column: Form */}
      <div className="w-full lg:w-[55%] xl:w-[60%] px-6 py-10 lg:px-16 border-r border-slate-200 bg-white">
        <form action={placeOrder} className="max-w-2xl mx-auto space-y-8">
          
          {/* Contact Section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">Contact</h2>
              <a href="#" className="text-sm font-medium text-blue-600 hover:underline">
                Sign in
              </a>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                name="shippingEmail"
                required
                placeholder="Email or mobile phone number"
                className="w-full rounded-md border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
              />
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                <span className="text-sm text-slate-700">Email me with news and offers</span>
              </label>
            </div>
          </section>

          {/* Delivery Section */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Delivery</h2>
            <div className="space-y-3">
              <select
                name="country"
                className="w-full rounded-md border border-slate-300 bg-white px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 appearance-none"
              >
                <option value="Bangladesh">Bangladesh</option>
              </select>
              
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  name="firstName"
                  placeholder="First name"
                  className="w-full rounded-md border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
                />
                <input
                  type="text"
                  name="lastName"
                  placeholder="Last name"
                  className="w-full rounded-md border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
                />
              </div>

              <input
                type="text"
                name="shippingAddress"
                required
                placeholder="Address"
                className="w-full rounded-md border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
              />
              
              <input
                type="text"
                name="apartment"
                placeholder="Apartment, suite, etc. (optional)"
                className="w-full rounded-md border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
              />

              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  name="city"
                  placeholder="City"
                  className="w-full rounded-md border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
                />
                <input
                  type="text"
                  name="postalCode"
                  placeholder="Postal code (optional)"
                  className="w-full rounded-md border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
                />
              </div>

              <input
                type="text"
                name="phone"
                placeholder="Phone"
                className="w-full rounded-md border border-slate-300 px-4 py-3 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 transition"
              />

              <label className="flex items-center gap-2 pt-1 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                <span className="text-sm text-slate-700">Save this information for next time</span>
              </label>
            </div>
          </section>

          {/* Shipping Method */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Shipping method</h2>
            <div className="rounded-md border border-slate-300 bg-white overflow-hidden shadow-sm divide-y divide-slate-200">
              <label className={`flex items-center justify-between px-4 py-4 cursor-pointer transition ${shippingMethod === "inside_dhaka" ? 'bg-blue-50 border-blue-500' : ''}`}>
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shippingMethod"
                    value="inside_dhaka"
                    checked={shippingMethod === "inside_dhaka"}
                    onChange={() => setShippingMethod("inside_dhaka")}
                    className="w-5 h-5 text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-slate-900">Inside Dhaka</span>
                </div>
                <span className="text-sm font-semibold text-slate-900">{settings.store.currencySymbol}80.00</span>
              </label>
              
              <label className={`flex items-center justify-between px-4 py-4 cursor-pointer transition ${shippingMethod === "outside_dhaka" ? 'bg-blue-50 border-blue-500' : ''}`}>
                <div className="flex items-center gap-3">
                  <input
                    type="radio"
                    name="shippingMethod"
                    value="outside_dhaka"
                    checked={shippingMethod === "outside_dhaka"}
                    onChange={() => setShippingMethod("outside_dhaka")}
                    className="w-5 h-5 text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-slate-900">Outside Dhaka</span>
                </div>
                <span className="text-sm font-semibold text-slate-900">{settings.store.currencySymbol}130.00</span>
              </label>
            </div>
          </section>

          {/* Payment */}
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Payment</h2>
              <p className="text-sm text-slate-500 mt-1">All transactions are secure and encrypted.</p>
            </div>
            
            <div className="rounded-md border border-blue-500 bg-blue-50 px-4 py-4 shadow-sm">
              <span className="text-sm font-medium text-slate-900">Cash on Delivery (COD)</span>
            </div>
          </section>

          {/* Billing Address */}
          <section className="space-y-4">
            <h2 className="text-xl font-semibold text-slate-900">Billing address</h2>
            <div className="rounded-md border border-slate-300 bg-white overflow-hidden shadow-sm divide-y divide-slate-200">
              <label className="flex items-center gap-3 px-4 py-4 cursor-pointer bg-blue-50">
                <input
                  type="radio"
                  name="billingAddress"
                  value="same"
                  defaultChecked
                  className="w-5 h-5 text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-900">Same as shipping address</span>
              </label>
              <label className="flex items-center gap-3 px-4 py-4 cursor-pointer">
                <input
                  type="radio"
                  name="billingAddress"
                  value="different"
                  className="w-5 h-5 text-blue-600 focus:ring-blue-500 border-slate-300 cursor-pointer"
                />
                <span className="text-sm font-medium text-slate-900">Use a different billing address</span>
              </label>
            </div>
          </section>

          <button
            type="submit"
            className="w-full md:w-auto bg-[#0058a3] hover:bg-[#004a89] text-white px-8 py-4 rounded-md font-medium text-lg transition-colors mt-4"
          >
            Complete order
          </button>
        </form>
      </div>

      {/* Right Column: Order Summary */}
      <div className="w-full lg:w-[45%] xl:w-[40%] bg-[#f5f5f5] px-6 py-10 lg:px-12 border-b lg:border-b-0 lg:border-l border-slate-200">
        <div className="max-w-md mx-auto sticky top-24 space-y-6">
          
          {/* Cart Items */}
          <div className="space-y-4">
            {cart.map((item) => {
              const product = products.find(p => p.slug === item.slug);
              return (
                <div key={item.slug} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-lg border border-slate-200 bg-white flex items-center justify-center shadow-sm">
                      {product ? (
                        <Image
                          src={product.image}
                          alt={item.name}
                          fill
                          unoptimized
                          className="object-cover rounded-lg"
                        />
                      ) : (
                        <span className="text-xs text-slate-400">No Img</span>
                      )}
                      <span className="absolute -top-2 -right-2 w-5 h-5 bg-slate-500 text-white text-xs font-medium rounded-full flex items-center justify-center shadow-sm">
                        {item.quantity}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-slate-900">{item.name}</span>
                  </div>
                  <span className="text-sm font-medium text-slate-900">
                    {settings.store.currencySymbol}{(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="border-t border-slate-300 pt-4 space-y-3">
            <div className="flex justify-between text-sm text-slate-600">
              <span>Subtotal</span>
              <span className="font-medium text-slate-900">{settings.store.currencySymbol}{subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-600">
              <span>Shipping</span>
              <span className="font-medium text-slate-900">{settings.store.currencySymbol}{shippingCost.toFixed(2)}</span>
            </div>
          </div>

          <div className="border-t border-slate-300 pt-4 flex items-center justify-between">
            <span className="text-base font-medium text-slate-900">Total</span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">{settings.store.currency}</span>
              <span className="text-2xl font-semibold text-slate-900">{settings.store.currencySymbol}{total.toFixed(2)}</span>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
}
