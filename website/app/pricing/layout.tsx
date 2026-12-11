import { MarketingShell } from "@/components/MarketingShell";

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MarketingShell>{children}</MarketingShell>;
}
