import { Clock, Moon, ShieldCheck } from "lucide-react";
import { TrustBadge } from "@/components/ui/TrustBadge";

export function OvernightTimeline() {
  return (
    <div className="rounded-xl border border-ep-teal/20 bg-gradient-to-br from-ep-teal/5 to-white p-4">
      <p className="mb-3 text-sm font-semibold text-ep-navy">
        Example schedule · confirm timing for your order
      </p>
      <div className="flex items-center justify-between gap-2 text-center text-xs">
        <div className="flex-1">
          <Moon size={18} className="mx-auto text-ep-blue" aria-hidden="true" />
          <p className="mt-1 font-medium text-ep-navy">You upload</p>
          <p className="text-ep-muted">~9pm EST</p>
        </div>
        <div className="h-px flex-1 bg-ep-teal/30" aria-hidden="true" />
        <div className="flex-1">
          <Clock
            size={18}
            className="mx-auto text-ep-teal"
            aria-hidden="true"
          />
          <p className="mt-1 font-medium text-ep-navy">We edit</p>
          <p className="text-ep-muted">Overnight IST</p>
        </div>
        <div className="h-px flex-1 bg-ep-teal/30" aria-hidden="true" />
        <div className="flex-1">
          <ShieldCheck
            size={18}
            className="mx-auto text-ep-green"
            aria-hidden="true"
          />
          <p className="mt-1 font-medium text-ep-navy">You download</p>
          <p className="text-ep-muted">~7am EST</p>
        </div>
      </div>
    </div>
  );
}

export function OrderTrustBadges() {
  return (
    <div className="flex flex-wrap gap-2">
      <TrustBadge icon={Clock} label="Timing varies by service" />
      <TrustBadge icon={ShieldCheck} label="Quality checks" />
      <TrustBadge icon={Moon} label="Evening upload OK" />
    </div>
  );
}
