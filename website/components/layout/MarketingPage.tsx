import { MarketingShell } from "@/components/MarketingShell";
import { PageHero } from "@/components/layout/PageHero";

interface MarketingPageProps {
  eyebrow?: string;
  title: string;
  description?: string;
  children: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}

export function MarketingPage({
  eyebrow,
  title,
  description,
  children,
  backHref,
  backLabel,
}: MarketingPageProps) {
  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-20 pb-24 md:pb-12">
      <PageHero
        eyebrow={eyebrow}
        title={title}
        description={description}
        backHref={backHref}
        backLabel={backLabel}
      />
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        {children}
      </div>
    </MarketingShell>
  );
}
