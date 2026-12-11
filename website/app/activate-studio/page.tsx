import { EmailAccountForm } from "@/components/auth/EmailAccountForm";
import { StudioSetupForm } from "@/components/auth/StudioSetupForm";
import { resolveAccountContext } from "@/lib/account-context";
import { getSessionUser } from "@/lib/supabase-server";

export default async function ActivateStudioPage({ searchParams }: {
  searchParams: Promise<{ setup?: string; type?: string }>;
}) {
  const user = await getSessionUser();
  const { setup, type } = await searchParams;
  const account = user?.email_confirmed_at ? await resolveAccountContext(user) : null;

  return (
    <main className="flex min-h-screen items-center justify-center bg-ep-mint px-4 py-16">
      {account?.redirectTo === "/activate-studio"
        ? <StudioSetupForm />
        : <EmailAccountForm mode="invite" studioVerification={setup === "1" ? type === "magiclink" ? "magiclink" : "invite" : undefined} />}
    </main>
  );
}
