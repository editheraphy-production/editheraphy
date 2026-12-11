import { MarketingShell } from "@/components/MarketingShell";

export default function PortfolioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MarketingShell>{children}</MarketingShell>;
}
