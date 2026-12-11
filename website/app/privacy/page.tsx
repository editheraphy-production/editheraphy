import { BUSINESS_EMAIL } from "@/lib/business-contact";
import { MarketingPage } from "@/components/layout/MarketingPage";

export const metadata = {
  title: "Privacy Policy | Editheraphy",
  description: "How Editheraphy collects, uses, and protects your data.",
};

export default function PrivacyPage() {
  return (
    <MarketingPage
      eyebrow="Legal"
      title="Privacy Policy"
      description="Last updated: December 2026. We take your data and your clients' property photos seriously."
    >
      <div className="prose prose-slate max-w-none prose-headings:font-display prose-headings:text-ep-ink prose-p:text-ep-muted prose-li:text-ep-muted">
        <h2>What we collect</h2>
        <p>
          When you place an order, we collect your name, email, order details,
          Google Drive links to source photos, and any notes you provide. We do
          not sell your data.
        </p>

        <h2>How we use your data</h2>
        <p>
          We use your information solely to fulfill editing orders, communicate
          about order status, and improve our service. Property photos are
          accessed only for the purpose of editing and are handled under strict
          confidentiality.
        </p>

        <p>
          If you join the AI Editor early-access list, we store your email and
          signup date to contact you about early access and launch. You can
          ask us to remove your email at any time.
        </p>

        <h2>Data retention</h2>
        <p>
          Order records are retained for business and legal purposes. Source
          files on Google Drive remain under your control; we recommend revoking
          editor access after delivery.
        </p>

        <h2>Your rights</h2>
        <p>
          You may request access to or deletion of your personal data by
          contacting us. For India DPDP and GDPR-related inquiries, email{" "}
          <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a>.
        </p>

        <h2>Contact</h2>
        <p>
          TheBrainCord operates Editheraphy. Questions about this policy:{" "}
          <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a>.
        </p>
      </div>
    </MarketingPage>
  );
}
