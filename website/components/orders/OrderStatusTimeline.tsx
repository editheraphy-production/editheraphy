import type { OrderStatus } from "@/types";
import { cn } from "@/lib/utils";
import { ORDER_STATUS_LABELS } from "@/lib/utils";
import { Check } from "lucide-react";

const TIMELINE: { status: OrderStatus; label: string }[] = [
  { status: "pending_payment", label: "Awaiting payment" },
  { status: "paid", label: "Paid — queued" },
  { status: "in_progress", label: "Editing in progress" },
  { status: "quality_check", label: "Quality review" },
  { status: "delivered", label: "Delivered" },
];

const STATUS_ORDER: OrderStatus[] = TIMELINE.map((s) => s.status);

function statusIndex(status: OrderStatus): number {
  if (status === "cancelled") return -1;
  return STATUS_ORDER.indexOf(status);
}

interface OrderStatusTimelineProps {
  status: OrderStatus;
  className?: string;
}

export function OrderStatusTimeline({
  status,
  className,
}: OrderStatusTimelineProps) {
  const current = statusIndex(status);
  const isCancelled = status === "cancelled";

  if (isCancelled) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        This order was cancelled.
      </div>
    );
  }

  return (
    <ol className={cn("space-y-0", className)}>
      {TIMELINE.map((step, index) => {
        const done = current > index;
        const active = current === index;

        return (
          <li key={step.status} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                  done && "bg-ep-teal text-white",
                  active && "bg-ep-blue text-white ring-4 ring-ep-blue/20",
                  !done && !active && "bg-ep-surface-2 text-ep-muted",
                )}
              >
                {done ? <Check size={14} aria-hidden="true" /> : index + 1}
              </span>
              {index < TIMELINE.length - 1 && (
                <span
                  className={cn(
                    "my-1 w-0.5 flex-1 min-h-[24px]",
                    done ? "bg-ep-teal" : "bg-ep-border",
                  )}
                  aria-hidden="true"
                />
              )}
            </div>
            <div
              className={cn("pb-6", index === TIMELINE.length - 1 && "pb-0")}
            >
              <p
                className={cn(
                  "text-sm font-semibold",
                  active
                    ? "text-ep-blue"
                    : done
                      ? "text-ep-navy"
                      : "text-ep-muted",
                )}
              >
                {ORDER_STATUS_LABELS[step.status] ?? step.label}
              </p>
              {active && (
                <p className="mt-0.5 text-xs text-ep-muted">Current step</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
