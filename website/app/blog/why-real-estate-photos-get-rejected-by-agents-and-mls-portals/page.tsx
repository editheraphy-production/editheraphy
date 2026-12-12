import { SAMPLE_OFFER } from "@/lib/sample-offer";
import type { Metadata } from "next";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { blogPosts } from "@/lib/blog";

const post = blogPosts[0];
const path = `/blog/${post.slug}`;

export const metadata: Metadata = {
  title: post.title,
  description: post.description,
  alternates: { canonical: path },
  openGraph: {
    title: post.title,
    description: post.description,
    url: path,
    type: "article",
  },
  twitter: {
    card: "summary",
    title: post.title,
    description: post.description,
  },
};

const checklist = [
  "Confirm the destination’s current file format, dimensions, size limits, and photo count.",
  "Check that the listing set is unbranded when required, including reflections and screens.",
  "Review every edit for accuracy; disclose staging or alterations where required.",
  "Inspect the full-size exports for sharpness, color, exposure, and distracting artifacts.",
  "Deliver the requested views and separate any branded marketing versions clearly.",
  "Open the exported files and confirm the filenames, order, and delivery instructions.",
];

export default function PhotoRejectionArticle() {
  return (
    <article>
      <header className="border-b border-ep-border bg-gradient-to-br from-ep-mint via-white to-ep-blue-50 px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14">
        <div className="mx-auto max-w-4xl">
          <SampleJourneyLink href="/blog" className="inline-flex items-center gap-2 rounded-sm text-sm font-medium text-ep-muted hover:text-ep-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ep-blue focus-visible:ring-offset-4">
            <ArrowLeft size={16} aria-hidden="true" /> Back to the blog
          </SampleJourneyLink>
          <p className="ep-label mt-10">{post.category}</p>
          <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-[1.12] tracking-tight text-ep-navy sm:text-5xl">
            Why real estate photos get rejected by agents and MLS portals
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-relaxed text-ep-muted sm:text-lg">
            A practical guide to common delivery problems and the checks that help listing photos get off to a smoother start.
          </p>
          <p className="mt-5 text-sm font-medium text-ep-muted">{post.readTime}</p>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="max-w-3xl space-y-6 text-base leading-8 text-ep-text sm:text-lg">
          <p>
            A real estate photo can look great on your screen and still be sent back by an agent or rejected during a listing upload. Sometimes the file does not meet the portal’s requirements; sometimes the image contains branding, an inaccurate edit, or a detail the client did not expect.
          </p>
          <p>
            Most problems fall into a few manageable categories: technical files, content and branding, editing choices, and missing deliverables. Knowing which one applies makes it easier to fix the issue and prevent it on the next shoot.
          </p>
          <aside className="rounded-2xl border border-ep-blue/20 bg-ep-blue-50 p-5 text-base leading-7 text-ep-navy sm:p-6">
            <strong>Start with the destination.</strong> MLS and portal requirements differ and can change. Ask the agent which system will receive the photos, then check its current rules before exporting or making edits.
          </aside>

          <section aria-labelledby="file-requirements" className="space-y-4 pt-4">
            <h2 id="file-requirements" className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">1. The files do not meet upload requirements</h2>
            <p>
              A portal may reject an unsupported file type, an image outside its dimension or file-size limits, or a damaged export. A file that uploads can still disappoint if it looks soft, overly compressed, or strangely colored on another screen.
            </p>
            <p>
              Before delivery, confirm the accepted format, pixel dimensions, size limit, and any limits on the number or order of images. Export to those specifications rather than relying on a preset from another client. Open a few exported files at full size and check for compression artifacts, unexpected cropping, and consistent color.
            </p>
          </section>

          <section aria-labelledby="branding" className="space-y-4 pt-4">
            <h2 id="branding" className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">2. Branding or contact details appear in the image</h2>
            <p>
              Many listing systems restrict branding in photos. A photographer’s watermark, brokerage logo, phone number, website address, or promotional text may be a problem where unbranded images are required. Branding can also show up on a sign, television screen, vehicle, or reflection.
            </p>
            <p>
              Review each image at a useful size and ask the agent about the destination’s rules. If the client also needs branded images for social media or other marketing, deliver them as a clearly labeled separate set. Do not assume the same version is suitable everywhere.
            </p>
          </section>

          <section aria-labelledby="accuracy" className="space-y-4 pt-4">
            <h2 id="accuracy" className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">3. An edit changes what the property appears to offer</h2>
            <p>
              Brightening a room and correcting color can help viewers see a space clearly. Removing a permanent feature, hiding damage, changing a view, or adding an amenity that does not exist can instead create a misleading impression. Rules and disclosure requirements depend on the listing service and local laws.
            </p>
            <p>
              Agree on the editing brief before work begins. Keep permanent features and material conditions accurately represented, and check the applicable rules before removing objects or changing a scene. For virtual staging, ask whether a disclosure or an unaltered companion image is required. When in doubt, raise the question with the agent before delivering the edit.
            </p>
          </section>

          <section aria-labelledby="quality" className="space-y-4 pt-4">
            <h2 id="quality" className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">4. The quality or style misses the client’s expectations</h2>
            <p>
              An agent may request revisions even when files meet the portal’s technical rules. Common concerns include dark interiors, blown-out windows, strong color casts, crooked verticals, excessive HDR, halos around objects, or edits that make rooms look unnatural. Inconsistent brightness from one image to the next can make an otherwise strong gallery feel unfinished.
            </p>
            <p>
              Ask for a reference gallery or sample before taking on a new client. Review straight lines, natural-looking colors, exposure, and fine details across the whole set. If a difficult window view or mixed lighting cannot be corrected convincingly, flag it rather than masking it with an aggressive edit.
            </p>
          </section>

          <section aria-labelledby="delivery" className="space-y-4 pt-4">
            <h2 id="delivery" className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">5. The delivery is incomplete or hard to use</h2>
            <p>
              A missing exterior, an omitted room, duplicate files, the wrong image order, or a gallery sent in the wrong format can hold up a listing. These are often brief or workflow issues rather than problems with the photo itself.
            </p>
            <p>
              Confirm the shot list, requested variants, naming convention, and delivery deadline with the client. Before sending, compare the final folder with the brief and make sure the recipient can identify the files intended for the listing.
            </p>
          </section>

          <section aria-labelledby="checklist" className="rounded-2xl border border-ep-border bg-ep-surface p-6 sm:p-8">
            <h2 id="checklist" className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">A pre-delivery checklist</h2>
            <ul className="mt-6 space-y-4 text-base leading-7">
              {checklist.map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2 size={20} className="mt-1 shrink-0 text-ep-teal" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="questions" className="space-y-5 pt-4">
            <h2 id="questions" className="text-2xl font-bold leading-tight tracking-tight sm:text-3xl">A few common questions</h2>
            <div>
              <h3 className="text-lg font-bold">Does every MLS use the same photo rules?</h3>
              <p className="mt-2">No. Requirements vary by system and may change, so verify the current guidance for the specific listing and portal.</p>
            </div>
            <div>
              <h3 className="text-lg font-bold">Can I use virtually staged photos?</h3>
              <p className="mt-2">That depends on the destination and applicable disclosure rules. Confirm with the agent and the listing service, and supply an unaltered version when required.</p>
            </div>
            <div>
              <h3 className="text-lg font-bold">What should I do if a photo is rejected?</h3>
              <p className="mt-2">Ask for the exact message or concern, identify whether it is a file, content, or quality issue, and check the current requirements before re-exporting or revising the image.</p>
            </div>
          </section>

          <section className="rounded-2xl bg-ep-navy p-6 text-white sm:p-9" aria-labelledby="editing-help">
            <h2 id="editing-help" className="text-2xl font-bold text-white">A clearer handoff starts with a good brief</h2>
            <p className="mt-3 text-base leading-7 text-slate-200">
              Share your style preferences and listing requirements with your editing team. {SAMPLE_OFFER}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <SampleJourneyLink href="/samples/request#request" className="btn-primary">Request a free sample <ArrowRight size={17} aria-hidden="true" /></SampleJourneyLink>
              <Link href="/services" className="inline-flex min-h-[46px] items-center rounded-lg border border-white/40 px-5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-ep-navy">Explore editing services</Link>
            </div>
          </section>
        </div>
      </div>
    </article>
  );
}
