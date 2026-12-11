#!/usr/bin/env node
/**
 * Scratch seed: insert ONE sample AI review round so /partners/dashboard's
 * "Final quality review" panel is demoable before the real AI review job exists.
 *
 * Deliberately NOT a migration — this is throwaway demo data, not schema. Run it
 * once against a non-production project, then delete the row when you're done.
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *     node apps/editheraphy/scripts/seed-review-cycle.mjs <partner_team_id>
 *
 * Cleanup:
 *   delete from edi_ai_review_cycles where id = '<printed id>';
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const teamId = process.argv[2];

if (!url || !key) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.",
  );
  process.exit(1);
}
if (!teamId) {
  console.error(
    "Usage: node apps/editheraphy/scripts/seed-review-cycle.mjs <partner_team_id>",
  );
  process.exit(1);
}

const db = createClient(url, key, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await db
  .from("edi_ai_review_cycles")
  .insert({
    partner_team_id: teamId,
    round_number: 1,
    status: "open",
    // Placeholder suggestions in the shape the panel renders. A real review job
    // will write these; this is illustrative demo content only.
    ai_suggestions: [
      "Living room (IMG_0142): vertical lines lean slightly left — worth a perspective nudge.",
      "Kitchen (IMG_0157): highlight clipping on the window frame.",
      "Exterior (IMG_0203): sky replacement edge looks soft around the roofline.",
    ],
  })
  .select("id, partner_team_id, round_number, status")
  .single();

if (error) {
  console.error("Seed failed:", error.message);
  process.exit(1);
}

console.log("Seeded review cycle:", data);
console.log(
  `Cleanup: delete from edi_ai_review_cycles where id = '${data.id}';`,
);
