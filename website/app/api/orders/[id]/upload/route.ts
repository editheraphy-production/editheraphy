import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase-server";
import { ALLOWED_INPUT_MIME_TYPES, MAX_INPUT_BYTES } from "@/lib/ai-edit";

// zod-api: exempt (multipart FormData/File input — not Zod-parseable;
// count/MIME-type/size are validated explicitly below instead)
const MAX_FILES = 50;

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: orderId } = await params;
  const db = createServiceClient();

  const { data: order } = await db
    .from("edi_orders")
    .select("id, status")
    .eq("id", orderId)
    .single();

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data" },
      { status: 400 },
    );
  }

  const files = formData
    .getAll("files")
    .filter((f): f is File => f instanceof File);

  if (files.length === 0) {
    return NextResponse.json({ error: "No files provided" }, { status: 400 });
  }
  if (files.length > MAX_FILES) {
    return NextResponse.json(
      { error: `Maximum ${MAX_FILES} files per upload` },
      { status: 400 },
    );
  }

  const uploaded: string[] = [];

  for (const file of files) {
    if (
      !ALLOWED_INPUT_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_INPUT_MIME_TYPES)[number],
      )
    ) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type}` },
        { status: 400 },
      );
    }
    if (file.size > MAX_INPUT_BYTES) {
      return NextResponse.json({ error: "File too large" }, { status: 400 });
    }

    const path = `${orderId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    const { error } = await db.storage
      .from("order-uploads")
      .upload(path, buffer, { contentType: file.type, upsert: false });

    if (error) {
      return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }
    uploaded.push(path);
  }

  return NextResponse.json({
    data: { paths: uploaded, count: uploaded.length },
  });
}
