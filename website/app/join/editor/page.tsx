import type { Metadata } from "next";
import Link from "next/link";
import { FolderOpen, Mail, UsersRound } from "lucide-react";
import { MarketingPage } from "@/components/layout/MarketingPage";
import { PartnerJoinForm } from "@/components/partners/PartnerJoinForm";

export const metadata: Metadata = {
  title: "Join as a Real Estate Photo Editor",
  description: "Apply to join Editheraphy as a solo real estate photo editor or studio.",
};

const steps = [
  {
    icon: FolderOpen,
    title: "Share your work",
    text: "Send a view-only portfolio link with examples of your real estate editing. Before-and-after examples help us see your style.",
  },
  {
    icon: Mail,
    title: "Hear from our team",
    text: "We’ll review your experience and portfolio and email you with a decision or a request for more examples.",
  },
  {
    icon: UsersRound,
    title: "Get set up",
    text: "Once approved, sign in with your registered Google email to access the partner dashboard.",
  },
];

export default function JoinEditorPage() {
  return (
    <MarketingPage
      title="Join Editheraphy as an editor"
      description="Edit real estate photography with us. Applications are open to solo editors and studios."
      backHref="/editors"
      backLabel="View editing teams"
    >
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <aside className="rounded-2xl border border-ep-border bg-white p-6">
          <h2 className="text-xl font-bold text-ep-navy">How to join</h2>
          <ol className="mt-5 space-y-5">
            {steps.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <Icon size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-ep-blue" />
                <div>
                  <h3 className="font-semibold text-ep-navy">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-ep-muted">{text}</p>
                </div>
              </li>
            ))}
          </ol>
          <Link href="/signin" className="mt-6 inline-block text-sm font-semibold text-ep-blue">
            Already approved? Sign in
          </Link>
        </aside>
        <section aria-labelledby="application-title" className="ep-proof-card p-5 sm:p-8">
          <h2 id="application-title" className="text-2xl font-bold text-ep-navy">Editor application</h2>
          <div className="mt-6"><PartnerJoinForm /></div>
        </section>
      </div>
    </MarketingPage>
  );
}
