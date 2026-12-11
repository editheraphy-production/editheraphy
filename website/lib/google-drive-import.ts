import "server-only";
import { z } from "zod";

const DriveMetadataSchema = z.object({
  id: z.string(),
  name: z.string(),
  mimeType: z.string(),
  size: z.string(),
  imageMediaMetadata: z.object({
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  }),
  md5Checksum: z.string().optional(),
});

function driveToken(): string {
  const token = process.env.GOOGLE_DRIVE_ACCESS_TOKEN;
  if (!token) throw new Error("Google Drive connector is not configured");
  return token;
}

export async function downloadExplicitDriveFile(fileId: string) {
  const headers = { Authorization: `Bearer ${driveToken()}` };
  const fields =
    "id,name,mimeType,size,md5Checksum,imageMediaMetadata(width,height)";
  const metadataResponse = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=${encodeURIComponent(fields)}&supportsAllDrives=true`,
    { headers, signal: AbortSignal.timeout(15_000) },
  );
  if (!metadataResponse.ok)
    throw new Error(
      `Drive metadata request failed (${metadataResponse.status})`,
    );
  const metadata = DriveMetadataSchema.parse(await metadataResponse.json());
  if (!["image/jpeg", "image/png", "image/webp"].includes(metadata.mimeType))
    throw new Error(`Unsupported Drive MIME type: ${metadata.mimeType}`);
  if (Number(metadata.size) > 25 * 1024 * 1024)
    throw new Error("Drive image exceeds 25 MB");
  const contentResponse = await fetch(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    { headers, signal: AbortSignal.timeout(30_000) },
  );
  if (!contentResponse.ok)
    throw new Error(`Drive download failed (${contentResponse.status})`);
  return {
    metadata,
    bytes: new Uint8Array(await contentResponse.arrayBuffer()),
  };
}
