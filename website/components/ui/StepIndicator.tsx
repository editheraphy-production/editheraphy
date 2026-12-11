"use client";

import { cn } from "@/lib/utils";

const STEP_LABELS = ["Select services", "Your files", "Review & pay"] as const;

interface StepIndicatorProps {
  currentStep: 1 | 2 | 3;
  onStepClick?: (step: 1 | 2 | 3) => void;
  canReachStep?: (step: 1 | 2 | 3) => boolean;
}

export function StepIndicator({
  currentStep,
  onStepClick,
  canReachStep,
}: StepIndicatorProps) {
  return (
    <div className="mb-10">
      <div className="flex items-center gap-2 sm:gap-3">
        {([1, 2, 3] as const).map((step) => {
          const isActive = currentStep === step;
          const isComplete = currentStep > step;
          const reachable = canReachStep?.(step) ?? step <= currentStep;

          return (
            <div key={step} className="flex flex-1 items-center gap-2 sm:gap-3">
              <button
                type="button"
                disabled={!reachable || !onStepClick}
                onClick={() => reachable && onStepClick?.(step)}
                aria-label={`Step ${step}: ${STEP_LABELS[step - 1]}`}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-sm font-bold transition-colors duration-200 sm:h-10 sm:w-10",
                  isActive &&
                    "bg-ep-blue text-white shadow-md shadow-ep-blue/25",
                  isComplete && !isActive && "bg-ep-teal text-white",
                  !isActive && !isComplete && "bg-ep-surface-2 text-ep-muted",
                  !reachable && "cursor-default opacity-60",
                )}
              >
                {step}
              </button>
              {step < 3 && (
                <div
                  className={cn(
                    "hidden h-0.5 flex-1 sm:block",
                    currentStep > step ? "bg-ep-teal" : "bg-ep-border",
                  )}
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-sm font-medium text-ep-muted">
        Step {currentStep} of 3 — {STEP_LABELS[currentStep - 1]}
      </p>
    </div>
  );
}
