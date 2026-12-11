import { NextResponse } from "next/server";
import { UpdateStatusSchema } from "@/lib/validations/admin";
import { createServiceClient } from "@/lib/supabase-server";
import { markOrderPaid } from "@/lib/payments";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const body = await req.json();
  const parsed = UpdateStatusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = createServiceClient();

  // Manual-payment path: the operator confirms payment was received outside
  // the site (PayPal invoice, bank transfer). Routes through markOrderPaid so
  // the transition stays idempotent and the client confirmation + operator
  // notification emails fire exactly as they would for a webhook payment.
  if (parsed.data.status === "paid") {
    const result = await markOrderPaid(id, {});
    if (result === "not_found") {
      return NextResponse.json(
        { data: null, error: "Order not found" },
        { status: 404 },
      );
    }
    const { data } = await db
      .from("edi_orders")
      .select("*, edi_order_items(*)")
      .eq("id", id)
      .single();
    return NextResponse.json({ data, error: null });
  }
  const { data, error } = await db
    .from("edi_orders")
    .update({ status: parsed.data.status })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json(
      { data: null, error: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ data, error: null });
}
