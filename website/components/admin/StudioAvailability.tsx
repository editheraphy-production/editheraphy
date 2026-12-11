"use client";

import { useState, type FormEvent } from "react";
import { STUDIO_AVAILABILITY, type StudioAvailability as Availability } from "@/lib/studio-availability";

type Studio = { id: string; display_name: string; availability: Availability };

export function StudioAvailability({ studios }: { studios: Studio[] }) {
  const [status, setStatus] = useState("");
  const [pending, setPending] = useState<string | null>(null);

  async function update(event: FormEvent<HTMLFormElement>, teamId: string) {
    event.preventDefault();
    const availability = new FormData(event.currentTarget).get("availability");
    setPending(teamId);
    setStatus("");
    try {
      const response = await fetch("/api/admin/studio-availability", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ teamId, availability }),
      });
      if (response.status === 401) { window.location.assign("/admin/login"); return; }
      const result = await response.json();
      setStatus(response.ok ? "Studio availability updated." : result.error);
    } catch {
      setStatus("Could not save availability. Try again.");
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="mt-5 space-y-2 rounded-xl border bg-white p-4">
      <h2 className="font-bold text-navy">Studio availability</h2>
      {studios.length === 0 && <p className="text-sm text-gray-600">No active studios.</p>}
      {studios.map((studio) => (
        <form key={studio.id} onSubmit={(event) => void update(event, studio.id)} className="flex flex-wrap items-end gap-2">
          <label className="block min-w-44 text-sm font-semibold">{studio.display_name}
            <select name="availability" defaultValue={studio.availability} className="mt-1 block w-full rounded border p-2">
              {Object.entries(STUDIO_AVAILABILITY).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <button disabled={pending !== null} className="rounded border px-3 py-2 text-sm font-semibold">{pending === studio.id ? "Saving…" : "Save status"}</button>
        </form>
      ))}
      {status && <p role="status" className="text-sm">{status}</p>}
    </section>
  );
}
