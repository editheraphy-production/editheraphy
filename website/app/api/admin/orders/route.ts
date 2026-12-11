import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase-server";

const OrderQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  status: z
    .enum([
      "pending_payment",
      "paid",
      "in_progress",
      "quality_check",
      "delivered",
      "cancelled",
    ])
    .nullable()
    .default(null),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = OrderQuerySchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    status: searchParams.get("status") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.issues[0]?.message ?? "Invalid query" },
      { status: 400 },
    );
  }

  const { page, status } = parsed.data;
  const pageSize = 25;

  const db = createServiceClient();
  let query = db
    .from("edi_orders")
    .select("*, edi_order_items(*)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * pageSize, page * pageSize - 1);

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error, count } = await query;

  if (error) {
    return NextResponse.json(
      { data: null, error: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ data, count, error: null });
}
