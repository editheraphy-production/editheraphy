import { NextResponse } from "next/server";
import { DeliverOrderSchema } from "@/lib/validations/admin";
import { createServiceClient } from "@/lib/supabase-server";
import { sendEmail, FROM_EMAIL } from "@/lib/resend";
import { deliveryEmailHtml } from "@/lib/email/delivery";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = DeliverOrderSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = createServiceClient();
  const { data: order, error } = await db
    .from("edi_orders")
    .update({
      status: "delivered",
      delivery_link: parsed.data.deliveryLink,
      delivery_notes: parsed.data.deliveryNotes ?? null,
      delivered_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error || !order) {
    return NextResponse.json(
      { data: null, error: error?.message ?? "Not found" },
      { status: 500 },
    );
  }

  // The order is already marked delivered above — an email failure must not
  // turn the response into a 500 and make the operator think delivery failed.
  let emailSent = false;
  if (process.env.RESEND_API_KEY) {
    emailSent = await sendEmail({
      from: FROM_EMAIL,
      to: order.client_email,
      subject: "✓ Your Edits Are Ready — Editheraphy",
      html: deliveryEmailHtml(order),
    })
      .then(() => true)
      .catch((err) => {
        console.error("[admin/deliver] delivery email failed:", err);
        return false;
      });
  }

  return NextResponse.json({ data: order, emailSent, error: null });
}
