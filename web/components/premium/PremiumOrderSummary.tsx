"use client";

import { Crown } from "lucide-react";
import {
  featureSummary,
  type PremiumPlanView,
} from "@/lib/subscription-mappers";
import type { CurrencyInfo } from "@/lib/currency";
import { BILLING_COUNTRY_OPTIONS } from "@/lib/currency";

type PremiumOrderSummaryProps = {
  plan: PremiumPlanView;
  /** Resolved billing currency — used to display the currency region badge. */
  currencyInfo?: CurrencyInfo;
};

export default function PremiumOrderSummary({ plan, currencyInfo }: PremiumOrderSummaryProps) {
  const features = featureSummary(plan.features);
  const regionLabel = currencyInfo
    ? BILLING_COUNTRY_OPTIONS.find((o) => o.code === currencyInfo.countryCode)?.label
    : null;

  return (
    <div className="rounded-[28px] border border-outline dark:border-border bg-gradient-to-br from-surface via-surface to-surface-alt/80 p-5 md:p-6 shadow-sm">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-[#FFFDF9] shadow-lg shadow-primary-rose/20">
          <Crown size={22} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-primary-rose">
            Order summary
          </p>
          <h2 className="text-xl font-semibold text-text-primary font-display tracking-tight">
            {plan.duration}
          </h2>
          <p className="text-xs font-medium text-text-secondary">{plan.name}</p>
        </div>
      </div>

      <p className="text-sm text-text-secondary font-medium leading-relaxed">
        {plan.tagline}
      </p>

      <p className="mt-2 text-[10px] font-semibold text-text-secondary opacity-70">
        EUR (€) · Secure Stripe Checkout
      </p>

      {features.length > 0 && (
        <ul className="mt-4 space-y-2 border-t border-outline/80 dark:border-border pt-4">
          {features.map((line) => (
            <li
              key={line}
              className="flex items-center gap-2 text-[11px] font-semibold text-text-primary"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-rose" />
              {line}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex items-end justify-between border-t border-outline/80 dark:border-border pt-4">
        <span className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          Total due today
        </span>
        <div className="text-right">
          <span className="text-2xl font-semibold text-text-primary font-display tracking-tight">
            {plan.priceLabel}
          </span>
          {plan.billingCycle === "monthly" && (
            <span className="ml-1 text-[10px] font-bold text-text-secondary">
              / month
            </span>
          )}
          {plan.billingCycle === "annual" && (
            <p className="text-[10px] font-medium text-text-secondary">
              Billed annually
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-text-secondary border-t border-dashed border-outline/60 dark:border-border pt-2.5">
        <span>Billed in:</span>
        <span className="font-bold text-text-primary">
          {plan.priceLabel} {plan.currency.toUpperCase()}
        </span>
      </div>

      {plan.save && (
        <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-[0.18em] text-primary-rose">
          {plan.save}
        </p>
      )}

    </div>
  );
}
