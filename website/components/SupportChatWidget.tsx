"use client";

import { useRef, useState, type FormEvent } from "react";
import { editheraphySupportChatConfig as config } from "@/lib/support-chat-config";

type Message = { role: "visitor" | "advisor"; text: string };

export function SupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const session = useRef("");
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const message = String(data.get("message") ?? "").trim();
    if (!handoff && !message) return;
    session.current ||= crypto.randomUUID();
    const payload = handoff
      ? {
          name: data.get("name") || undefined,
          email: data.get("email") || undefined,
          phone: data.get("phone") || undefined,
          source_path: window.location.pathname,
        }
      : { message };
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch(handoff ? "/api/support/handoff" : "/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, session_id: session.current }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again.");
      if (handoff) {
        setStatus(result.message);
      } else {
        setMessages((previous) => [
          ...previous,
          { role: "visitor", text: message },
          { role: "advisor", text: result.reply },
        ]);
        setHandoff(result.needs_handoff);
      }
      form.reset();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-6 right-6 z-[120]">
      {open ? (
        <section ref={panel} tabIndex={-1} aria-label="Editheraphy support" className="mb-3 w-[min(24rem,calc(100vw-3rem))] rounded-xl border bg-white p-4 text-slate-900 shadow-xl">
          <div className="flex justify-between">
            <h2 className="font-semibold">{config.personaName} · {config.personaSubtitle}</h2>
            <button type="button" onClick={() => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()); }}>Close</button>
          </div>
          <div role="log" className="my-3 max-h-52 space-y-2 overflow-auto whitespace-pre-wrap text-sm">
            <p>{config.welcomeMessage.replaceAll("**", "")}</p>
            {messages.map(({ role, text }, index) => (
              <p key={index}><strong>{role === "visitor" ? "You" : config.personaName}: </strong>{text}</p>
            ))}
          </div>
          <form onSubmit={submit} className="space-y-2">
            {handoff ? (
              <>
                <p>{config.handoffDescription}</p>
                <input className="w-full rounded border p-2" name="name" aria-label="Name" placeholder="Name" maxLength={100} />
                <input className="w-full rounded border p-2" name="email" type="email" aria-label="Email" placeholder="Email" maxLength={254} />
                <input className="w-full rounded border p-2" name="phone" type="tel" aria-label="Phone" placeholder="Phone" maxLength={30} />
              </>
            ) : (
              <textarea className="w-full rounded border p-2" name="message" aria-label="Support message" placeholder={config.inputPlaceholder} maxLength={1500} required />
            )}
            <button className="rounded bg-blue-700 px-3 py-2 text-white" type="submit" disabled={busy}>
              {busy ? "Sending…" : handoff ? config.handoffSubmitLabel : "Send"}
            </button>{" "}
            <button type="button" disabled={busy} onClick={() => { setHandoff(!handoff); setStatus(""); }}>
              {handoff ? "Back to chat" : "Talk to a human"}
            </button>
          </form>
          <p role="status" className="mt-2 text-sm">{status}</p>
        </section>
      ) : (
        <button ref={trigger} type="button" className="rounded-full bg-blue-700 px-4 py-3 text-white shadow-lg" onClick={() => { setOpen(true); requestAnimationFrame(() => panel.current?.focus()); }}>
          {config.triggerLabel}
        </button>
      )}
    </div>
  );
}
