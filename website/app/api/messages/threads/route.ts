import { NextResponse } from "next/server";
import { requirePortalCaller, portalErrorResponse } from "@/lib/portal-session";

// zod-api: exempt GET-only list; no request input — team comes from the session.

// A studio's inbox: every client on the team, by CODE NAME only, with the
// latest activity and unread count.
export async function GET() {
  try {
    const caller = await requirePortalCaller(["editor"]);
    if (caller.kind !== "editor") throw new Error("unreachable");

    const [{ data: clients, error: cErr }, { data: messages, error: mErr }] =
      await Promise.all([
        caller.db
          .from("edi_partner_clients")
          .select("id, code_name, default_style_preset, created_at")
          .eq("partner_team_id", caller.teamId)
          .order("created_at", { ascending: false }),
        caller.db
          .from("edi_team_messages")
          .select("partner_client_id, created_at, sender, read_by_team_at")
          .eq("partner_team_id", caller.teamId)
          .order("created_at", { ascending: false })
          .limit(1000),
      ]);
    if (cErr) throw new Error(cErr.message);
    if (mErr) throw new Error(mErr.message);

    const stats = new Map<string, { lastAt: string; unread: number }>();
    for (const m of messages ?? []) {
      const s = stats.get(m.partner_client_id) ?? {
        lastAt: m.created_at,
        unread: 0,
      };
      if (m.sender === "client" && !m.read_by_team_at) s.unread += 1;
      stats.set(m.partner_client_id, s);
    }

    const threads = (clients ?? [])
      .map((c) => ({
        clientId: c.id as string,
        clientCode: c.code_name as string,
        stylePreset: (c.default_style_preset as string | null) ?? null,
        lastMessageAt: stats.get(c.id)?.lastAt ?? null,
        unread: stats.get(c.id)?.unread ?? 0,
      }))
      .sort((a, b) =>
        (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""),
      );

    return NextResponse.json({ threads });
  } catch (err) {
    return portalErrorResponse(err);
  }
}
