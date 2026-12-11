import type { Metadata } from "next";
import { EmailAccountForm } from "@/components/auth/EmailAccountForm";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ep-surface px-6 py-16">
      <EmailAccountForm mode="verify" />
    </main>
  );
}
