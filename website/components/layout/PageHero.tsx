import { SampleJourneyLink } from "@/components/samples/SampleJourneyLink";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  className?: string;
  children?: React.ReactNode;
}

export function PageHero({
  eyebrow,
  title,
  description,
  backHref = "/",
  backLabel = "Back to home",
  className,
  children,
}: PageHeroProps) {
  return (
    <section
      className={cn(
        "border-b border-ep-border bg-gradient-to-br from-ep-mint via-white to-ep-blue-50/40 px-4 py-12 sm:px-6 sm:py-16",
        className,
      )}
    >
      <div className="mx-auto max-w-5xl">
        <SampleJourneyLink
          href={backHref}
          className="mb-6 inline-flex cursor-pointer items-center gap-2 text-sm text-ep-muted transition-colors hover:text-ep-blue"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          {backLabel}
        </SampleJourneyLink>
        {eyebrow ? <p className="ep-label">{eyebrow}</p> : null}
        <h1
          className="mt-3 font-bold text-ep-navy"
          style={{ fontSize: "var(--type-h2)" }}
        >
          {title}
        </h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-base text-ep-muted">
            {description}
          </p>
        ) : null}
        {children ? <div className="mt-6">{children}</div> : null}
      </div>
    </section>
  );
}
