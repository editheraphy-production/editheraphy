import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";

const QueueBatchSchema = z.object({
  editType: z
    .enum(["sky_replacement", "twilight_conversion"])
    .default("sky_replacement"),
  imageCount: z.number().int().min(1).max(50).default(1),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: orderId } = await params;
  const body = await req.json().catch(() => ({}));
  const parsed = QueueBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const db = createServiceClient();
  const { data: order } = await db
    .from("edi_orders")
    .select("id, status")
    .eq("id", orderId)
    .single();

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (order.status !== "paid" && order.status !== "in_progress") {
    return NextResponse.json(
      { error: "Order must be paid before queuing a batch" },
      { status: 409 },
    );
  }

  const { editType, imageCount } = parsed.data;

  const { data: batch, error: batchErr } = await db
    .from("edi_order_processing_batches")
    .insert({
      order_id: orderId,
      status: "queued",
      total_items: imageCount,
      completed_items: 0,
    })
    .select()
    .single();

  if (batchErr || !batch) {
    return NextResponse.json(
      { error: "Failed to create batch" },
      { status: 500 },
    );
  }

  const items = Array.from({ length: imageCount }, () => ({
    batch_id: batch.id,
    edit_type: editType,
    status: "pending",
  }));

  await db.from("edi_order_batch_items").insert(items);

  await db
    .from("edi_orders")
    .update({ status: "in_progress" })
    .eq("id", orderId)
    .eq("status", "paid");

  return NextResponse.json({ data: batch });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: orderId } = await params;
  const db = createServiceClient();

  const { data: batches } = await db
    .from("edi_order_processing_batches")
    .select("*, edi_order_batch_items(*)")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false });

  return NextResponse.json({ data: batches ?? [] });
}
