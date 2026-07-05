import { cookies } from "next/headers";

export type CartItem = {
  slug: string;
  name: string;
  price: number;
  quantity: number;
};

export function parseCart(rawValue?: string): CartItem[] {
  try {
    const parsed = JSON.parse(rawValue || "[]") as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((item): item is CartItem => {
      if (!item || typeof item !== "object") {
        return false;
      }

      const candidate = item as Partial<CartItem>;
      return typeof candidate.slug === "string" && typeof candidate.name === "string" && typeof candidate.price === "number" && typeof candidate.quantity === "number";
    });
  } catch {
    return [];
  }
}

export async function getCartState() {
  const cookieStore = await cookies();
  return {
    cart: parseCart(cookieStore.get("cart")?.value),
    cookieStore,
  };
}

export async function saveCart(cart: CartItem[]) {
  const cookieStore = await cookies();
  cookieStore.set("cart", JSON.stringify(cart), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
}
