import { MarketingShell } from "@/components/MarketingShell";

export default function OrderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <MarketingShell contentClassName="min-h-screen bg-ep-mint pt-20 pb-24 md:pb-12">
      {children}
    </MarketingShell>
  );
}
