import type { Metadata } from "next";
import { OrderCheckout } from "@/components/order/OrderCheckout";
import Link from "next/link";
import { worksetsEnabled } from "@/lib/worksets/server";
import { isPayPalConfigured } from "@/lib/paypal";

export const metadata: Metadata = { title: "Order Real Estate Photo Editing" };

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ cancelled?: string }>;
}) {
  const { cancelled } = await searchParams;
  const paymentMode = isPayPalConfigured() ? "paypal" : process.env.STRIPE_SECRET_KEY ? "stripe" : "manual";

  return (
    <>
      {worksetsEnabled() && (
        <aside className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-ep-border bg-white p-4">
            <div><strong>Preview your photo edits first</strong><p className="text-sm text-ep-muted">Review watermarked photos before paying for the originals.</p></div>
            <Link href="/worksets?new=1" className="font-semibold text-ep-blue">Start a preview-first workset</Link>
          </div>
        </aside>
      )}
      <OrderCheckout paymentMode={paymentMode} cancelled={cancelled === "true"} />
    </>
  );
}
