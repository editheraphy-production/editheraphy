import "server-only";
import sharp from "sharp";
import { WORKSET_IMAGE_LIMIT_BYTES, WORKSET_PREVIEW_BUCKET, WORKSET_IMAGE_BUCKET, type WORKSET_IMAGE_TYPES } from "./contracts";
import { WorksetError, type Workset } from "./server";
import type { createServiceClient } from "@/lib/supabase-server";

type MediaType = (typeof WORKSET_IMAGE_TYPES)[number];
const extensions: Record<MediaType, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export function originalPath(row: Workset, id: string, mediaType: MediaType) {
  return `${row.id}/${row.revision}/${id}.${extensions[mediaType]}`;
}

export async function prepareWorksetImage(
  db: ReturnType<typeof createServiceClient>, row: Workset, id: string, mediaType: MediaType,
) {
  const original = originalPath(row, id, mediaType);
  const { data, error } = await db.storage.from(WORKSET_IMAGE_BUCKET).download(original);
  if (error || !data || data.size > WORKSET_IMAGE_LIMIT_BYTES) {
    throw new WorksetError(400, "Upload a supported image under 25 MB before preparing a preview.");
  }

  let derivative: Buffer;
  try {
    const input = sharp(Buffer.from(await data.arrayBuffer()), { limitInputPixels: 80_000_000 });
    const metadata = await input.metadata();
    if (metadata.format !== (mediaType === "image/jpeg" ? "jpeg" : extensions[mediaType]) ||
        (metadata.pages ?? 1) !== 1 || !metadata.width || !metadata.height) {
      throw new Error("Unsupported image");
    }
    const { data: resized, info } = await input.rotate().resize(1200, 1200, {
      fit: "inside", withoutEnlargement: true,
    }).toBuffer({ resolveWithObject: true });
    const size = Math.min(32, Math.floor(Math.min(info.width, info.height) / 8));
    if (size < 8) throw new Error("Image too small");
    const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}"><defs><pattern id="watermark" width="${size * 8}" height="${size * 3}" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)"><text x="${size / 3}" y="${size * 2}" font-family="sans-serif" font-weight="bold" font-size="${size}" fill="white" fill-opacity=".62" stroke="#182036" stroke-opacity=".48" stroke-width="1">EDITHERAPHY</text></pattern></defs><rect width="100%" height="100%" fill="url(#watermark)"/></svg>`);
    derivative = await sharp(resized).composite([{ input: overlay }]).webp({ quality: 72 }).toBuffer();
  } catch {
    throw new WorksetError(400, "Upload a valid single-image JPEG, PNG or WebP.");
  }

  const preview = `${row.id}/${row.revision}/${id}.webp`;
  const stored = await db.storage.from(WORKSET_PREVIEW_BUCKET).upload(preview, derivative, {
    contentType: "image/webp", upsert: true,
  });
  if (stored.error) throw stored.error;
  return { id, original, preview };
}
