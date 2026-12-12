"use client";

import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import { ArrowRight, Send, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { LogoMark } from "@/components/brand/LogoMark";
import { editheraphySupportChatConfig as config } from "@/lib/support-chat-config";

type Message = { role: "visitor" | "advisor"; text: string };
const input = "w-full rounded-xl border border-ep-border bg-ep-surface px-3 py-2 text-sm focus:border-ep-blue focus:outline-none";

export function SupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [handoff, setHandoff] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const session = useRef("");
  const panel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const conversation = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);

  useEffect(() => {
    const log = conversation.current;
    if (log && messages.length > 0) log.scrollTop = log.scrollHeight;
  }, [messages]);

  function close() {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  }

  async function send(message: string, form?: HTMLFormElement, contact?: FormData) {
    if (busy || (!contact && !message)) return;
    session.current ||= crypto.randomUUID();
    setBusy(true);
    setStatus("");
    try {
      const payload = contact ? {
        name: contact.get("name") || undefined,
        email: contact.get("email") || undefined,
        phone: contact.get("phone") || undefined,
        source_path: window.location.pathname,
      } : { message };
      const response = await fetch(contact ? "/api/support/handoff" : "/api/support/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, session_id: session.current }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Please try again.");
      if (contact) {
        setStatus(result.message);
      } else {
        setMessages((previous) => [...previous, { role: "visitor", text: message }, { role: "advisor", text: result.reply }]);
      }
      form?.reset();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    void send(String(fields.get("message") ?? "").trim(), form, handoff ? fields : undefined);
  }

  return (
    <div className="fixed bottom-5 right-4 z-[120] font-sans sm:bottom-6 sm:right-6">
      <section id="ask-edit-panel" ref={panel} tabIndex={-1} inert={!open} aria-hidden={!open} aria-labelledby="ask-edit-title"
        onKeyDown={(event) => { if (event.key === "Escape") close(); }}
        className={`absolute bottom-[calc(100%+12px)] right-0 flex max-h-[calc(100dvh-6rem)] w-[min(25rem,calc(100vw-2rem))] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-ep-border bg-white text-ep-navy shadow-2xl transition-[opacity,transform,visibility] duration-200 motion-reduce:transition-none ${open ? "visible translate-y-0 scale-100 opacity-100" : "invisible pointer-events-none translate-y-3 scale-95 opacity-0"}`}>
        <header className="flex shrink-0 items-center gap-3 bg-gradient-to-r from-ep-navy to-blue-800 px-4 py-3 text-white">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white"><LogoMark size={26} /></span>
          <div className="min-w-0 flex-1"><h2 id="ask-edit-title" className="font-bold">Ask Edit</h2><p className="text-xs text-blue-100">{config.personaSubtitle}</p></div>
          <button type="button" aria-label="Close chat" onClick={close} className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-white/15"><X size={19} aria-hidden="true" /></button>
        </header>
        <div className="min-h-0 overflow-y-auto">
          <div ref={conversation} role="log" aria-label="Conversation" className="max-h-52 space-y-2 overflow-y-auto p-4 text-sm">
            <p className="rounded-2xl rounded-tl-sm bg-ep-blue-50 p-3">{config.welcomeMessage}</p>
            {messages.map(({ role, text }, index) => (
              <p key={index} className={`w-fit max-w-[94%] whitespace-pre-wrap break-words rounded-2xl p-3 ${role === "visitor" ? "ml-auto rounded-tr-sm bg-ep-navy text-white" : "rounded-tl-sm bg-ep-blue-50"}`}>
                <span className="sr-only">{role === "visitor" ? "You" : "Edit"}: </span>{text}
              </p>
            ))}
          </div>
          {!handoff && messages.length === 0 && (
            <div className="flex flex-wrap gap-2 px-4 pb-3" aria-label="Suggested questions">
              {config.suggestions.map((prompt) => <button key={prompt} type="button" disabled={busy} onClick={() => void send(prompt)}
                className="rounded-full border border-ep-blue/25 px-3 py-1.5 text-left text-xs font-semibold text-ep-blue hover:bg-ep-blue-50 disabled:opacity-50">{prompt}</button>)}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 border-t border-ep-border px-4 py-3">
            <button type="button" disabled={busy} onClick={() => { setHandoff(!handoff); setStatus(""); }}
              className="rounded-full bg-ep-blue px-3 py-2 text-xs font-bold text-white hover:bg-blue-800">
              {handoff ? "Back to chat" : "Connect with an Editor"}
            </button>
            <SampleJourneyLink href="/samples/request#request" onClick={close} className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-ep-blue hover:underline">Request a free sample <ArrowRight size={13} aria-hidden="true" /></SampleJourneyLink>
            <SampleJourneyLink href="/editors" onClick={close} className="px-2 py-1 text-xs font-semibold text-ep-blue hover:underline">Browse teams</SampleJourneyLink>
          </div>
          <form onSubmit={submit} className="space-y-2 px-4 pb-4">
            {handoff ? (
              <>
                <p className="text-sm text-ep-muted">{config.handoffDescription}</p>
                <input className={input} name="name" aria-label="Name" autoComplete="name" placeholder="Your name" maxLength={100} />
                <input className={input} name="email" type="email" aria-label="Email" autoComplete="email" placeholder="Email" maxLength={254} />
                <input className={input} name="phone" type="tel" aria-label="Phone" autoComplete="tel" placeholder="Phone" maxLength={30} />
              </>
            ) : (
              <textarea className={input} name="message" aria-label="Support message" placeholder={config.inputPlaceholder} maxLength={1500} rows={2} required />
            )}
            <button className="inline-flex items-center gap-2 rounded-xl bg-ep-navy px-4 py-2 text-sm font-bold text-white hover:bg-blue-900 disabled:opacity-50" type="submit" disabled={busy}>
              <Send size={15} aria-hidden="true" /> {busy ? "Sending…" : handoff ? config.handoffSubmitLabel : "Send"}
            </button>
            {status && <p role="status" className="text-sm text-ep-navy">{status}</p>}
          </form>
        </div>
      </section>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls="ask-edit-panel" aria-label={open ? "Close Ask Edit" : config.triggerLabel}
        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-ep-navy to-ep-blue px-4 py-3 text-sm font-bold text-white shadow-lg transition-shadow hover:shadow-xl"
        onClick={() => open ? close() : setOpen(true)}>
        {open ? <X size={18} aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />} {open ? "Close" : config.triggerLabel}
      </button>
    </div>
  );
}
