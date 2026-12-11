import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StickyOrderBar } from "@/components/layout/StickyOrderBar";

interface MarketingShellProps {
  children: React.ReactNode;
  /** Extra top padding below fixed navbar (default 96px). */
  contentClassName?: string;
}

export function MarketingShell({
  children,
  contentClassName = "pt-24 min-h-screen pb-20 md:pb-0",
}: MarketingShellProps) {
  return (
    <>
      <Navbar />
      <main className={contentClassName}>{children}</main>
      <Footer />
      <StickyOrderBar />
    </>
  );
}
