"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  { id: 1, label: "Services" },
  { id: 2, label: "Files & delivery" },
  { id: 3, label: "Review" },
] as const;

type Step = (typeof steps)[number]["id"];

export function StepIndicator({
  currentStep,
  onStepClick,
  canReachStep,
}: {
  currentStep: Step;
  onStepClick: (step: Step) => void;
  canReachStep: (step: Step) => boolean;
}) {
  return (
    <nav aria-label="Order progress" className="mb-6">
      <ol className="grid grid-cols-3 gap-1 rounded-2xl border border-ep-border bg-white p-1.5 sm:gap-2">
        {steps.map(({ id, label }) => (
          <li key={id} className="min-w-0">
            <button
              type="button"
              disabled={!canReachStep(id)}
              onClick={() => onStepClick(id)}
              aria-current={id === currentStep ? "step" : undefined}
              className={cn(
                "flex min-h-12 w-full items-center justify-center gap-1.5 rounded-xl px-1 text-center text-[11px] font-semibold leading-tight sm:gap-2 sm:px-2 sm:text-sm",
                id === currentStep ? "bg-ep-navy text-white" : "text-ep-navy hover:bg-ep-blue-50 disabled:text-ep-muted disabled:hover:bg-transparent",
              )}
            >
              <span aria-hidden="true" className={cn(
                "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] sm:h-6 sm:w-6",
                id === currentStep ? "bg-white/15" : "bg-ep-blue-50 text-ep-blue",
              )}>
                {id < currentStep ? <Check size={13} /> : id}
              </span>
              {label}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}
