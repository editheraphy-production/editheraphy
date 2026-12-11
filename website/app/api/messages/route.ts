import { NextResponse } from "next/server";
import { z } from "zod";
import {
  requirePortalCaller,
  portalErrorResponse,
  teamEditorEmails,
  type PortalCaller,
} from "@/lib/portal-session";
import { MessageSchema, redactContactDetails } from "@/lib/samples";
import { notifyNewMessage } from "@/lib/email/sample-notify";

// Photographer ⇄ studio messaging, mediated by Editheraphy.
//   * Studios only ever see the client's code name.
//   * Photographers see the studio's public name.
//   * Emails/phone numbers/chat-app links are redacted before storage.
//   * No email address of either party is ever returned by this route.

const EMAIL_THROTTLE_MS = 30 * 60 * 1000;

interface Thread {
  clientId: string;
  teamId: string;
  clientCode: string;
  teamName: string;
}

async function resolveThread(
  caller: PortalCaller,
  requestedClientId: string | undefined,
): Promise<Thread | Response> {
  const db = caller.db;
  let clientId: string;
  let teamId: string;

  if (caller.kind === "photographer") {
    if (!caller.teamId) {
      return NextResponse.json(
        { error: "You'll be able to message a studio once you're matched." },
        { status: 409 },
      );
    }
    clientId = caller.clientId;
    teamId = caller.teamId;
  } else {
    if (!requestedClientId) {
      return NextResponse.json({ error: "clientId required" }, { status: 400 });
    }
    clientId = requestedClientId;
    teamId = caller.teamId;
  }

  // Confirms the client really belongs to this studio (editor path) and reads
  // the ONLY client field a studio may see.
  const [{ data: client }, { data: team }] = await Promise.all([
    db
      .from("edi_partner_clients")
      .select("id, code_name, partner_team_id")
      .eq("id", clientId)
      .maybeSingle(),
    db
      .from("edi_partner_teams")
      .select("display_name")
      .eq("id", teamId)
      .maybeSingle(),
  ]);
  if (!client || client.partner_team_id !== teamId) {
    return NextResponse.json({ error: "Thread not found" }, { status: 404 });
  }

  return {
    clientId,
    teamId,
    clientCode: client.code_name as string,
    teamName: team?.display_name ?? "Your studio",
  };
}

export async function GET(req: Request) {
  try {
    const caller = await requirePortalCaller(["editor", "photographer"]);
    const url = new URL(req.url);
    const clientIdParam = url.searchParams.get("clientId") ?? undefined;
    if (clientIdParam && !z.string().uuid().safeParse(clientIdParam).success) {
      return NextResponse.json({ error: "Invalid clientId" }, { status: 400 });
    }

    const thread = await resolveThread(caller, clientIdParam);
    if (thread instanceof Response) return thread;

    const { data, error } = await caller.db
      .from("edi_team_messages")
      .select("id, created_at, sender, body, redacted")
      .eq("partner_client_id", thread.clientId)
      .eq("partner_team_id", thread.teamId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);

    // Mark the other side's messages read for this viewer.
    const readColumn =
      caller.kind === "editor" ? "read_by_team_at" : "read_by_client_at";
    const otherSender = caller.kind === "editor" ? "client" : "team";
    await caller.db
      .from("edi_team_messages")
      .update({ [readColumn]: new Date().toISOString() })
      .eq("partner_client_id", thread.clientId)
      .eq("partner_team_id", thread.teamId)
      .eq("sender", otherSender)
      .is(readColumn, null);

    const mine = caller.kind === "editor" ? "team" : "client";
    return NextResponse.json({
      thread: {
        clientCode: thread.clientCode,
        teamName: thread.teamName,
      },
      messages: (data ?? []).reverse().map((m) => ({
        id: m.id,
        createdAt: m.created_at,
        sender: m.sender,
        body: m.body,
        redacted: m.redacted,
        mine: m.sender === mine,
      })),
    });
  } catch (err) {
    return portalErrorResponse(err);
  }
}

export async function POST(req: Request) {
  try {
    const caller = await requirePortalCaller(["editor", "photographer"]);

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }
    const parsed = MessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid request" },
        { status: 400 },
      );
    }

    const thread = await resolveThread(caller, parsed.data.clientId);
    if (thread instanceof Response) return thread;

    const { text, redacted } = redactContactDetails(parsed.data.body);
    const sender = caller.kind === "editor" ? "team" : "client";

    // Throttle notification emails: skip if this sender already has an unread
    // message in the thread from the last 30 minutes.
    const unreadColumn =
      sender === "team" ? "read_by_client_at" : "read_by_team_at";
    const { count: recentUnread } = await caller.db
      .from("edi_team_messages")
      .select("id", { count: "exact", head: true })
      .eq("partner_client_id", thread.clientId)
      .eq("partner_team_id", thread.teamId)
      .eq("sender", sender)
      .is(unreadColumn, null)
      .gte(
        "created_at",
        new Date(Date.now() - EMAIL_THROTTLE_MS).toISOString(),
      );

    const { data: inserted, error } = await caller.db
      .from("edi_team_messages")
      .insert({
        partner_client_id: thread.clientId,
        partner_team_id: thread.teamId,
        sender,
        sender_user_id: caller.userId,
        body: text,
        redacted,
      })
      .select("id, created_at")
      .single();
    if (error || !inserted) throw new Error(error?.message ?? "insert failed");

    if (!recentUnread) {
      if (sender === "client") {
        await notifyNewMessage({
          to: await teamEditorEmails(caller.db, thread.teamId),
          fromLabel: `client ${thread.clientCode}`,
          dashboardPath: "/partners/dashboard",
        });
      } else {
        const { data: client } = await caller.db
          .from("edi_partner_clients")
          .select("contact_email")
          .eq("id", thread.clientId)
          .maybeSingle();
        if (client?.contact_email) {
          await notifyNewMessage({
            to: [client.contact_email],
            fromLabel: thread.teamName,
            dashboardPath: "/client-portal",
          });
        }
      }
    }

    return NextResponse.json({
      ok: true,
      redacted,
      message: {
        id: inserted.id,
        createdAt: inserted.created_at,
        sender,
        body: text,
        redacted,
        mine: true,
      },
    });
  } catch (err) {
    return portalErrorResponse(err);
  }
}
