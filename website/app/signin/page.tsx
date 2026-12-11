import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/supabase-server";
import { resolveAccountContext } from "@/lib/account-context";
import { SignInCard } from "@/components/auth/SignInCard";
import { safeNextPath } from "@/lib/site-url";

export const metadata: Metadata = { title: "Sign in" };

// The single door. Nobody picks a role — resolveAccountContext reads which
// tables the account appears in and routes accordingly.
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string; reset?: string }>;
}) {
  const { next, error, reset } = await searchParams;
  const safeNext = safeNextPath(next ?? null) ?? undefined;

  // Already signed in? Don't show a login form — go where they belong.
  const user = await getSessionUser();

  if (user) {
    const account = await resolveAccountContext(user);
    redirect(safeNext ?? account.redirectTo);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-ep-surface px-6 py-16">
      <SignInCard
        googleEnabled={process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true"}
        next={safeNext}
        initialError={error}
        passwordReset={reset === "success"}
      />
    </main>
  );
}
