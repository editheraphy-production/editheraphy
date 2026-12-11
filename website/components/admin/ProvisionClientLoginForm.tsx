"use client";

import { type FC, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { PARTNER_CLIENT_ROLE } from "@/lib/partners-portal";

interface ClientRow {
  id: string;
  partner_team_id: string;
  business_name: string;
  contact_email: string | null;
  auth_user_id: string | null;
}

interface Team {
  id: string;
  display_name: string;
}

interface Props {
  teams: Team[];
  clients: ClientRow[];
}

// Admin-facing form: issues a photographer client-portal login and binds it to an
// existing edi_partner_clients row. Only clients without a login are selectable.
// The operator types the issued password here — never stored in source.
export const ProvisionClientLoginForm: FC<Props> = ({ teams, clients }) => {
  const router = useRouter();
  const [teamId, setTeamId] = useState(teams[0]?.id ?? "");
  const [clientId, setClientId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "ok" | "error">(
    "idle",
  );
  const [message, setMessage] = useState("");

  // Only unbound clients on the selected team.
  const options = useMemo(
    () =>
      clients.filter((c) => c.partner_team_id === teamId && !c.auth_user_id),
    [clients, teamId],
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("saving");
    setMessage("");

    const res = await fetch("/api/admin/partners/provision", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role: PARTNER_CLIENT_ROLE,
        partnerTeamId: teamId,
        partnerClientId: clientId,
        email: email.trim(),
        password,
      }),
    });
    const json = await res.json().catch(() => ({}));

    if (!res.ok) {
      setStatus("error");
      setMessage(json.error ?? "Could not provision client login.");
      return;
    }

    setStatus("ok");
    setMessage(`Client login created for ${email.trim()}.`);
    setClientId("");
    setEmail("");
    setPassword("");
    router.refresh();
  }

  if (teams.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        No partner teams yet — add a team before issuing client logins.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Partner team
          </label>
          <select
            value={teamId}
            onChange={(e) => {
              setTeamId(e.target.value);
              setClientId("");
            }}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.display_name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Photographer client
          </label>
          <select
            required
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">
              {options.length === 0
                ? "No clients awaiting a login"
                : "Select client…"}
            </option>
            {options.map((c) => (
              <option key={c.id} value={c.id}>
                {c.business_name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-gray-600">
            Login email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="photographer@example.com"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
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
            placeholder="Issued password (min 8 chars)"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 font-mono text-sm"
            autoComplete="off"
          />
        </div>
      </div>

      {message && (
        <p
          className={`text-sm ${status === "error" ? "text-red-600" : "text-teal"}`}
        >
          {message}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "saving" || options.length === 0}
        className="rounded-lg bg-navy px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy/90 disabled:opacity-60"
      >
        {status === "saving" ? "Creating…" : "Provision client login"}
      </button>
    </form>
  );
};
