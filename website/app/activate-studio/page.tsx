import { EmailAccountForm } from "@/components/auth/EmailAccountForm";

export default function ActivateStudioPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ep-mint px-4 py-16">
      <EmailAccountForm mode="invite" />
    </main>
  );
}
