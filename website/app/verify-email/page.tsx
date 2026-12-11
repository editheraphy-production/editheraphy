import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/supabase-server";
import { EmailAccountForm } from "@/components/auth/EmailAccountForm";

export const metadata: Metadata = { title: "Verify your email" };

export default async function VerifyEmailPage() {
  if ((await getSessionUser())?.email_confirmed_at) redirect("/join/photographer");
  return (
    <main className="flex min-h-screen items-center justify-center bg-ep-surface px-6 py-16">
      <EmailAccountForm mode="verify" />
    </main>
  );
}
