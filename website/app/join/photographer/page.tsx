import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { MarketingShell } from "@/components/MarketingShell";
import { PageHero } from "@/components/layout/PageHero";
import { getSessionUser } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";
import { PhotographerJoinForm } from "@/components/auth/PhotographerJoinForm";
import { EmailAccountForm } from "@/components/auth/EmailAccountForm";
import { GoogleButton } from "@/components/auth/GoogleButton";

export const metadata: Metadata = { title: "Join as a photographer" };

// Two states in one route: sign in first, then name the studio. Keeping them
// on one URL means the Google round-trip returns here rather than dumping the
// person back at a generic sign-in with their intent lost.
export default async function PhotographerJoinPage() {
  const user = await getSessionUser();

  const verified = user?.email_confirmed_at ? user : null;

  if (verified) {
    // Already known to us? Don't ask them to register twice.
    const account = await resolveAccountContext(verified);
    if (account.role !== "unknown" && account.role !== "customer") redirect(account.redirectTo);
  }

  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-20 pb-24 md:pb-12">
      <PageHero
        eyebrow="Photographers"
        title={verified ? "One last thing" : "Create your account"}
        description={
          verified
            ? "Tell us what to call your studio and your portal is ready."
            : "Create an account and verify your email to open your portal."
        }
      />

      <div className="mx-auto max-w-md px-4 pb-16 sm:px-6">
        {verified ? (
          <div className="rounded-2xl border border-ep-border bg-white p-6">
            <p className="mb-5 text-sm text-ep-muted">
              Signed in as <span className="font-semibold text-ep-navy">{verified.email}</span>
            </p>
            <PhotographerJoinForm
              defaultName={
                typeof verified.user_metadata?.full_name === "string"
                  ? verified.user_metadata.full_name
                  : ""
              }
            />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <EmailAccountForm mode={user ? "verify" : "signup"} />
            {process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" && (
              <div className="w-full max-w-sm">
                <GoogleButton next="/join/photographer" />
              </div>
            )}
          </div>
        )}
      </div>
    </MarketingShell>
  );
}
