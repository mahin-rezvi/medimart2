"use server";

import { redirect } from "next/navigation";
import { createOrder } from "@/lib/store";
import { getCartState, saveCart } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { sendInvoiceEmail } from "@/lib/mail";

export async function placeOrder(formData: FormData) {
  const { cart } = await getCartState();
  
  const firstName = String(formData.get("firstName") || "").trim();
  const lastName = String(formData.get("lastName") || "").trim();
  const shippingName = `${firstName} ${lastName}`.trim();
  const shippingEmail = String(formData.get("shippingEmail") || "").trim();
  const shippingAddress = String(formData.get("shippingAddress") || "").trim();
  const shippingMethod = String(formData.get("shippingMethod") || "inside_dhaka");
  const shippingPhone = String(formData.get("shippingPhone") || "").trim();
  if (!shippingName || !shippingEmail || !shippingAddress) {
    throw new Error("Please complete the shipping details");
  }

  // Calculate shipping cost based on the method
  const shippingCost = shippingMethod === "inside_dhaka" ? 80 : 130;
  
  const user = await getCurrentUser();
  const order = await createOrder({
    userId: user?.id,
    items: cart,
    shippingName,
    shippingEmail,
    shippingAddress,
    shippingCost,
    shippingPhone,
  });

  try {
    await sendInvoiceEmail(order);
  } catch {
    console.error("Invoice email could not be sent for the saved order.");
  }

  await saveCart([]);
  redirect(`/order-confirmed?orderId=${order.id}`);
}
