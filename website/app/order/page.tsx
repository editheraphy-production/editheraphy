import type { Metadata } from "next";
import { OrderCheckout } from "@/components/order/OrderCheckout";
import { isPayPalConfigured } from "@/lib/paypal";

export const metadata: Metadata = { title: "Order Real Estate Photo Editing" };

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ cancelled?: string }>;
}) {
  const { cancelled } = await searchParams;
  const paymentMode = isPayPalConfigured() ? "paypal" : process.env.STRIPE_SECRET_KEY ? "stripe" : "manual";

  return <OrderCheckout paymentMode={paymentMode} cancelled={cancelled === "true"} />;
}
