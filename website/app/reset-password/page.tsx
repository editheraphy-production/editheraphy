import type { Metadata } from "next";
import { EmailAccountForm } from "@/components/auth/EmailAccountForm";

export const metadata: Metadata = { title: "Reset your password" };

export default function ResetPasswordPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ep-surface px-6 py-16">
      <EmailAccountForm mode="recovery" />
    </main>
  );
}
