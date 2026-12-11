import { MarketingShell } from "@/components/MarketingShell";

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <MarketingShell>{children}</MarketingShell>;
}
