import { getSiteSettings, getProducts } from "@/lib/store";
import { getCartState } from "@/lib/cart";
import CheckoutClient from "./checkout-client";

export default async function CheckoutPage() {
  const [{ cart }, settings, products] = await Promise.all([
    getCartState(),
    getSiteSettings(),
    getProducts(),
  ]);

  return <CheckoutClient cart={cart} settings={settings} products={products} />;
}
