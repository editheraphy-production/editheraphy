import { BUSINESS_EMAIL } from "@/lib/business-contact";
import { MarketingPage } from "@/components/layout/MarketingPage";

export const metadata = {
  title: "Terms of Service | Editheraphy",
  description: "Terms governing use of Editheraphy photo editing services.",
};

export default function TermsPage() {
  return (
    <MarketingPage
      eyebrow="Legal"
      title="Terms of Service"
      description="Last updated: June 2026. By using Editheraphy, you agree to these terms."
    >
      <div className="prose prose-slate max-w-none prose-headings:font-display prose-headings:text-ep-ink prose-p:text-ep-muted prose-li:text-ep-muted">
        <h2>Service description</h2>
        <p>
          Editheraphy provides managed real-estate photo editing. You submit
          source files via Google Drive; we deliver edited files according to
          your selected services and turnaround tier.
        </p>

        <h2>Orders and payment</h2>
        <p>
          Pricing is displayed at checkout. Payment terms and invoicing may vary
          by account type. Orders are confirmed upon successful submission and
          acknowledgment.
        </p>

        <h2>Turnaround and revisions</h2>
        <p>
          Standard turnaround is 24 hours from order acceptance unless a rush
          tier was selected. One round of reasonable revisions is included per
          order where noted in your service selection.
        </p>

        <h2>Your content</h2>
        <p>
          You represent that you have the right to submit photos for editing.
          You retain ownership of your images. We use them only to perform the
          ordered edits.
        </p>

        <h2>Limitation of liability</h2>
        <p>
          Our liability is limited to the amount paid for the specific order in
          question. We are not liable for indirect or consequential damages.
        </p>

        <h2>Contact</h2>
        <p>
          Questions about these terms:{" "}
          <a href={`mailto:${BUSINESS_EMAIL}`}>{BUSINESS_EMAIL}</a>.
        </p>
      </div>
    </MarketingPage>
  );
}
