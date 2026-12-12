import type { Metadata } from "next";
import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import { ArrowRight, BookOpen, CheckCircle2, Image as ImageIcon } from "lucide-react";
import { blogPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "Practical guides on real estate photography, photo editing, and delivering better listing images.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "Blog · Editheraphy",
    description: "Practical guides for real estate photographers and their clients.",
    url: "/blog",
    type: "website",
  },
};

export default function BlogPage() {
  return (
    <>
      <section className="border-b border-ep-border bg-gradient-to-br from-ep-mint via-white to-ep-blue-50 px-4 py-16 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <p className="ep-label">The Editheraphy blog</p>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold tracking-tight text-ep-navy sm:text-5xl">
            Better images. Better listings.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-ep-muted sm:text-lg">
            Practical ideas for real estate photographers, from the shoot to the final delivery.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20" aria-labelledby="latest-articles">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="ep-label">Insights &amp; advice</p>
            <h2 id="latest-articles" className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Latest articles</h2>
          </div>
        </div>

        <div className="grid gap-6">
          {blogPosts.map((post) => (
            <article key={post.slug} className="ep-proof-card grid overflow-hidden md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              <div aria-hidden="true" className="relative flex min-h-52 items-center justify-center overflow-hidden bg-ep-navy p-8 sm:min-h-64">
                <div className="absolute -right-12 -top-16 h-60 w-60 rounded-full bg-ep-blue/30 blur-3xl" />
                <div className="absolute -bottom-16 -left-8 h-48 w-48 rounded-full bg-ep-teal/30 blur-3xl" />
                <div className="relative w-full max-w-xs rounded-2xl border border-white/20 bg-white/10 p-6 text-white shadow-xl backdrop-blur-sm">
                  <div className="flex items-center justify-between text-blue-100">
                    <ImageIcon size={26} />
                    <CheckCircle2 size={22} />
                  </div>
                  <div className="mt-8 h-2 w-2/3 rounded-full bg-white/80" />
                  <div className="mt-3 h-2 w-full rounded-full bg-white/25" />
                  <div className="mt-3 h-2 w-4/5 rounded-full bg-white/25" />
                  <p className="mt-7 text-xs font-semibold uppercase tracking-[0.18em] text-blue-100">The delivery checklist</p>
                </div>
              </div>
              <div className="flex flex-col items-start justify-center p-6 sm:p-9 lg:p-12">
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ep-blue">
                  <span>{post.category}</span><span aria-hidden="true">·</span><span className="text-ep-muted">{post.readTime}</span>
                </div>
                <h3 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-ep-navy sm:text-3xl">
                  <SampleJourneyLink href={`/blog/${post.slug}`} className="rounded-sm hover:text-ep-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ep-blue focus-visible:ring-offset-4">{post.title}</SampleJourneyLink>
                </h3>
                <p className="mt-4 leading-relaxed text-ep-muted">{post.description}</p>
                <SampleJourneyLink href={`/blog/${post.slug}`} className="mt-6 inline-flex items-center gap-2 rounded-sm font-semibold text-ep-blue hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ep-blue focus-visible:ring-offset-4">
                  Read article <ArrowRight size={17} aria-hidden="true" />
                </SampleJourneyLink>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-10 flex items-start gap-3 rounded-2xl bg-ep-surface p-5 text-sm leading-relaxed text-ep-muted">
          <BookOpen size={20} className="mt-0.5 shrink-0 text-ep-blue" aria-hidden="true" />
          <p>Explore practical advice to make your photography workflow smoother, from capture through delivery.</p>
        </div>
      </section>
    </>
  );
}
