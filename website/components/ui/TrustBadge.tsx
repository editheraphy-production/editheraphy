import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface TrustBadgeProps {
  icon: LucideIcon;
  label: string;
  className?: string;
}

export function TrustBadge({ icon: Icon, label, className }: TrustBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-ep-border bg-white px-3 py-1 text-xs font-semibold text-ep-navy",
        className,
      )}
    >
      <Icon size={14} className="shrink-0 text-ep-teal" aria-hidden="true" />
      {label}
    </span>
  );
}
