import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/supabase-server";
import { EmailAccountForm } from "@/components/auth/EmailAccountForm";

export const metadata: Metadata = { title: "Verify your email" };

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  if ((await getSessionUser())?.email_confirmed_at) redirect("/join/photographer");
  return (
    <main className="flex min-h-screen items-center justify-center bg-ep-surface px-6 py-16">
      <div className="w-full max-w-sm">
        {error === "link" && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">That confirmation link expired or was already used. Enter your code or request a new one.</p>}
        <EmailAccountForm mode="verify" />
      </div>
    </main>
  );
}
