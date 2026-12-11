"use client";

import { useQuery } from "@tanstack/react-query";
import { Wallet } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatCents } from "@/lib/pricing";

// Latest ledger balance for the signed-in editor's team (RLS-scoped). The ledger
// is append-only and system-written, so this is read-only here.
async function fetchBalanceCents(): Promise<number> {
  const { data, error } = await supabase
    .from("edi_partner_credit_ledger")
    .select("balance_after_cents")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.balance_after_cents ?? 0;
}

export function CreditBalance() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["partner-credit-balance"],
    queryFn: fetchBalanceCents,
  });

  return (
    <section className="rounded-2xl border border-ep-border bg-white p-6">
      <div className="flex items-center gap-2 text-ep-blue">
        <Wallet className="h-5 w-5" aria-hidden />
        <h2 className="text-sm font-semibold uppercase tracking-wide">
          AI credit balance
        </h2>
      </div>
      <p className="mt-3 text-3xl font-extrabold text-ep-navy">
        {isLoading ? "…" : isError ? "—" : formatCents(data ?? 0)}
      </p>
      <p className="mt-3 text-sm leading-relaxed text-ep-muted">
        Credits cover Editheraphy AI edits. New teams start with a signup /
        referral grant, and each client gets a monthly free-image tier before
        per-image charges apply. Editheraphy tops up and adjusts balances —
        reach out if you need more.
      </p>
    </section>
  );
}
