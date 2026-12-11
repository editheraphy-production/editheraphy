"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Send, ShieldCheck } from "lucide-react";

interface ThreadMessage {
  id: string;
  createdAt: string;
  sender: "client" | "team" | "admin";
  body: string;
  redacted: boolean;
  mine: boolean;
}

interface ThreadResponse {
  thread: { clientCode: string; teamName: string };
  messages: ThreadMessage[];
}

interface MessageThreadProps {
  // Team callers pass the client they're talking to; photographers omit it.
  clientId?: string;
  viewer: "team" | "client";
}

const URL_RE = /(https?:\/\/[^\s<>"]+)/g;

// Renders links as clickable without dangerouslySetInnerHTML.
function Linkified({ text }: { text: string }) {
  const parts = text.split(URL_RE);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={p}
            target="_blank"
            rel="noopener noreferrer"
            className="break-all underline"
          >
            {p}
          </a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

export function MessageThread({ clientId, viewer }: MessageThreadProps) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const key = ["messages", clientId ?? "self"];

  const { data, isLoading, error } = useQuery({
    queryKey: key,
    queryFn: async (): Promise<ThreadResponse> => {
      const qs = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
      const res = await fetch(`/api/messages${qs}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not load messages");
      return json as ThreadResponse;
    },
    refetchInterval: 15_000,
  });

  const send = useMutation({
    mutationFn: async (body: string) => {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, clientId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not send");
      return json as { redacted: boolean };
    },
    onSuccess: (res) => {
      setDraft("");
      setNotice(
        res.redacted
          ? "Contact details were removed — keep conversations on Editheraphy."
          : "",
      );
      qc.invalidateQueries({ queryKey: key });
      qc.invalidateQueries({ queryKey: ["message-threads"] });
    },
    onError: (e: Error) => setNotice(e.message),
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "nearest" });
  }, [data?.messages.length]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (body) send.mutate(body);
  }

  const counterpart =
    viewer === "team"
      ? `Client ${data?.thread.clientCode ?? ""}`
      : (data?.thread.teamName ?? "Your studio");

  return (
    <div className="flex h-[28rem] flex-col rounded-2xl border border-ep-border bg-white">
      <div className="flex items-center justify-between border-b border-ep-border px-4 py-3">
        <p className="font-semibold text-ep-navy">{counterpart}</p>
        <span className="inline-flex items-center gap-1 text-xs text-ep-muted">
          <ShieldCheck className="h-3.5 w-3.5 text-ep-teal" aria-hidden />
          Private via Editheraphy
        </span>
      </div>

      <div
        className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
        aria-live="polite"
      >
        {isLoading ? (
          <p className="text-sm text-ep-muted">Loading…</p>
        ) : error ? (
          <p className="text-sm text-red-600">{(error as Error).message}</p>
        ) : data && data.messages.length === 0 ? (
          <p className="text-sm text-ep-muted">
            No messages yet. Share shoot instructions, deadlines or revision
            notes here.
          </p>
        ) : (
          data?.messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${
                  m.mine
                    ? "bg-ep-blue text-white"
                    : m.sender === "admin"
                      ? "bg-ep-amber/15 text-ep-navy"
                      : "bg-ep-surface text-ep-navy"
                }`}
              >
                {m.sender === "admin" && (
                  <p className="mb-0.5 text-xs font-semibold">Editheraphy</p>
                )}
                <p className="whitespace-pre-wrap break-words">
                  <Linkified text={m.body} />
                </p>
                <p
                  className={`mt-1 text-[10px] ${m.mine ? "text-white/70" : "text-ep-muted"}`}
                >
                  {new Date(m.createdAt).toLocaleString(undefined, {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-ep-border p-3">
        {notice && <p className="mb-2 text-xs text-ep-muted">{notice}</p>}
        <div className="flex gap-2">
          <label htmlFor={`msg-${clientId ?? "self"}`} className="sr-only">
            Message
          </label>
          <textarea
            id={`msg-${clientId ?? "self"}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder="Write a message…"
            className="flex-1 resize-none rounded-lg border border-ep-border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ep-teal"
          />
          <button
            type="submit"
            disabled={send.isPending || !draft.trim()}
            className="inline-flex items-center justify-center rounded-lg bg-ep-blue px-4 text-white disabled:opacity-50"
            aria-label="Send message"
          >
            {send.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Send className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
