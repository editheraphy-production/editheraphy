"use client";

import { type FC, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface Team {
  id: string;
  display_name: string;
}

interface Props {
  teams: Team[];
}

// Admin-facing form: creates a partner editor login by POSTing to
// /api/admin/partners/provision. The operator types the Editheraphy-issued
// password here — it is never stored in source. Cleared from state on success.
export const ProvisionPartnerForm: FC<Props> = ({ teams }) => {
  const router = useRouter();
  const [partnerTeamId, setPartnerTeamId] = useState(teams[0]?.id ?? "");
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setMessage("");

    const res = await fetch("/api/admin/partners/provision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        partnerTeamId,
        email: email.trim(),
        displayName: displayName.trim() || undefined,
        password,
      }),
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      setStatus("error");
      setMessage(json.error ?? "Could not provision login.");
      return;
    }

    setStatus("ok");
    setMessage(`Login created for ${email.trim()}.`);
    setEmail("");
    setDisplayName("");
    setPassword("");
    router.refresh();
  }

  if (teams.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        No partner teams found. Add a team to <code>edi_partner_teams</code>{" "}
        first.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">
          Partner team
        </label>
        <select
          value={partnerTeamId}
          onChange={(e) => setPartnerTeamId(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.display_name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Editor email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="team@example.com"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Display name (optional)
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g. Creative Estates team"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-gray-600">
          Issued password
        </label>
        <input
          type="text"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Editheraphy-issued password (min 8 chars)"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm"
          autoComplete="off"
        />
        <p className="mt-1 text-xs text-gray-400">
          Give this password to the editor over a secure channel. It is not
          stored anywhere in the app — only the hashed credential in Supabase
          Auth.
        </p>
      </div>

      {message && (
        <p
          className={`text-sm ${
            status === "error" ? "text-red-600" : "text-teal"
          }`}
        >
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "saving"}
        className="rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy/90 disabled:opacity-60"
      >
        {status === "saving" ? "Creating…" : "Provision login"}
      </button>
    </form>
  );
};
