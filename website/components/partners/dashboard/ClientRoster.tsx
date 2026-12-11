"use client";

import { useQuery } from "@tanstack/react-query";
import { EyeOff } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface ClientWithAllowance {
  id: string;
  code_name: string;
  default_style_preset: string | null;
  edi_client_ai_allowance:
    | { free_images_used: number; free_image_cap: number }[]
    | null;
}

// RLS scopes rows to the signed-in editor's team; column grants (migration 14)
// make business_name / contact_email unselectable for editors entirely. Clients
// are onboarded by Editheraphy (sample approval or admin), never by the studio.
async function fetchClients(): Promise<ClientWithAllowance[]> {
  const { data, error } = await supabase
    .from("edi_partner_clients")
    .select(
      "id, code_name, default_style_preset, edi_client_ai_allowance(free_images_used, free_image_cap)",
    )
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as ClientWithAllowance[]) ?? [];
}

export function ClientRoster() {
  const {
    data: clients,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["partner-clients"],
    queryFn: fetchClients,
  });

  return (
    <section className="rounded-2xl border border-ep-border bg-white p-6">
      <h2 className="text-lg font-bold text-ep-navy">Your clients</h2>
      <p className="mt-1 flex items-start gap-1.5 text-sm text-ep-muted">
        <EyeOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
        Photographers matched to your studio, shown by their Editheraphy code.
        Editheraphy keeps client identities and contact details private.
      </p>

      <div className="mt-5 overflow-x-auto">
        {isLoading ? (
          <p className="py-6 text-sm text-ep-muted">Loading clients…</p>
        ) : error ? (
          <p className="py-6 text-sm text-red-600">
            {(error as Error).message}
          </p>
        ) : !clients || clients.length === 0 ? (
          <p className="py-6 text-sm text-ep-muted">
            No clients yet. Win one by delivering a great free sample.
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-ep-border text-left text-xs text-ep-muted">
                <th className="pb-2 pr-4 font-semibold">Client code</th>
                <th className="pb-2 pr-4 font-semibold">Style profile</th>
                <th className="pb-2 font-semibold">Free AI images</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => {
                const a = c.edi_client_ai_allowance?.[0];
                const used = a?.free_images_used ?? 0;
                const cap = a?.free_image_cap ?? 30;
                return (
                  <tr key={c.id} className="border-b border-ep-border/60">
                    <td className="py-2.5 pr-4 font-mono font-medium text-ep-navy">
                      {c.code_name}
                    </td>
                    <td className="py-2.5 pr-4 text-ep-muted">
                      {c.default_style_preset ?? "—"}
                    </td>
                    <td className="py-2.5 text-ep-muted">
                      {used}/{cap} used
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
