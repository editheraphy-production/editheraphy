import { supabase } from "@/lib/supabase";

// Fire-and-forget notification trigger for a row that was just inserted from the
// browser. The row is already committed before this runs, so a failure here must
// never surface to the user — callers should not await it in a way that can fail
// their submission. Server-side, /api/partners/notify re-reads the row under the
// caller's own token, so this cannot generate mail about rows they can't see.
export function notifyPartnerEvent(
  kind: "ai_request" | "invoice_request",
  id: string,
): void {
  void (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;

      await fetch("/api/partners/notify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ kind, id }),
      });
    } catch (err) {
      console.error("[partners] notify failed", err);
    }
  })();
}
