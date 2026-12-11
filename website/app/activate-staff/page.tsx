import { EmailAccountForm } from "@/components/auth/EmailAccountForm";

export const metadata = { title: "Set up staff access" };

export default async function ActivateStaff({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-ep-mint px-4 py-16">
      <EmailAccountForm mode={type === "recovery" ? "recovery" : "invite"} staff />
    </main>
  );
}
