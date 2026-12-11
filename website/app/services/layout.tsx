import { MarketingShell } from "@/components/MarketingShell";

export default function ServicesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MarketingShell>{children}</MarketingShell>;
}
