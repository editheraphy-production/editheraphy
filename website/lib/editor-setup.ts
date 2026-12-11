import "server-only";
import { createHmac, randomInt } from "node:crypto";

export function editorSetupHash(code: string) {
  const key = process.env.EDITOR_SETUP_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Studio setup is unavailable");
  return createHmac("sha256", key).update(`editheraphy/editor-setup/v1/${code}`).digest("hex");
}

export async function issueEditorSetup<T>(write: (hash: string) => PromiseLike<{ data: T; error: { code: string } | null }>) {
  for (let attempt = 0; attempt < 12; attempt++) {
    const code = randomInt(0, 10_000).toString().padStart(4, "0");
    const { data, error } = await write(editorSetupHash(code));
    if (error?.code !== "P0002") return { data, error, code };
  }
  return { data: null, error: { code: "code_pool_busy" }, code: null };
}
