"use client";

import { Check } from "lucide-react";

type Step = { id: string; label: string };

type PremiumStepIndicatorProps = {
  steps: Step[];
  currentIndex: number;
};

export default function PremiumStepIndicator({
  steps,
  currentIndex,
}: PremiumStepIndicatorProps) {
  return (
    <ol className="flex items-center gap-2 md:gap-3" aria-label="Checkout progress">
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const active = index === currentIndex;

        return (
          <li key={step.id} className="flex items-center gap-2 md:gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
                  done
                    ? "bg-primary-rose text-[#FFFDF9]"
                    : active
                      ? "bg-primary-rose/15 text-primary-rose ring-2 ring-primary-rose/40"
                      : "bg-surface-dim text-text-secondary"
                }`}
              >
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={`text-[10px] font-bold uppercase tracking-wider md:text-[11px] ${
                  active || done ? "text-text-primary" : "text-text-secondary"
                }`}
              >
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <span
                className={`hidden h-px w-6 md:block md:w-10 ${
                  done ? "bg-primary-rose/50" : "bg-outline"
                }`}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
