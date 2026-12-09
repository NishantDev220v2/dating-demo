import type {
  CurrentSubscription,
  PlanFeature,
  SubscriptionPlan,
} from "@/lib/api/subscription";
import {
  formatMoney,
  type BillingCurrency,
  type CurrencyInfo,
} from "@/lib/currency";

export type PremiumPlanView = {
  id: string;
  name: string;
  duration: string;
  priceLabel: string;
  /** Numeric price in the resolved currency (for formatting). */
  priceAmount: number;
  tagline: string;
  save: string | null;
  planType: string;
  billingCycle: string;
  features: PlanFeature | null;
  /** The resolved currency for this plan view. */
  currency: BillingCurrency;
  /** The currency symbol (e.g. "$", "£", "€"). */
  currencySymbol: string;
};

/**
 * Format a price in the given currency.
 * Falls back to USD if no currency provided.
 */
export function formatPlanPrice(
  price: number,
  currency: BillingCurrency = "eur",
): string {
  if (!Number.isFinite(price)) return "—";
  return formatMoney(price, currency);
}

function billingDurationLabel(cycle: string): string {
  switch (cycle) {
    case "monthly":
      return "Monthly";
    case "quarterly":
      return "3 Months";
    case "annual":
      return "Annual";
    default:
      return cycle ? cycle.charAt(0).toUpperCase() + cycle.slice(1) : "Plan";
  }
}

function planTagline(plan: SubscriptionPlan): string {
  if (plan.planType === "free") return "Get started for free";
  switch (plan.billingCycle) {
    case "monthly":
      return "Flexible monthly billing";
    case "annual":
      return "Best value for committed daters";
    default:
      return plan.planName;
  }
}

/** Compare paid plans by monthly-equivalent price for a simple save badge. */
function computeSaveBadge(
  plan: SubscriptionPlan,
  plans: SubscriptionPlan[],
): string | null {
  if (plan.planType === "free" || plan.billingCycle === "monthly") return null;

  const monthly = plans.find(
    (p) => p.planType === "paid" && p.billingCycle === "monthly",
  );
  if (!monthly?.price || !plan.price) return null;

  const months = plan.billingCycle === "annual" ? 12 : plan.billingCycle === "quarterly" ? 3 : 1;
  const equivalentMonthly = plan.price / months;
  const savings = Math.round((1 - equivalentMonthly / monthly.price) * 100);
  if (savings <= 0) return null;
  return `SAVE ${savings}%`;
}

/**
 * Pick the per-currency price amount for a plan.
 * Falls back to `plan.price` (which is the base/USD amount).
 */
function resolvePriceAmount(
  plan: SubscriptionPlan,
  currency: BillingCurrency,
): number {
  const byC = plan.pricesByCurrency;
  if (byC) {
    const specific = byC[currency];
    if (specific != null && Number.isFinite(specific)) return specific;
  }
  return plan.price;
}

export function mapPlansToPremiumViews(
  plans: SubscriptionPlan[],
  currencyInfo?: CurrencyInfo,
): PremiumPlanView[] {
  const currency: BillingCurrency = currencyInfo?.currency ?? "eur";
  const currencySymbol = currencyInfo?.symbol ?? "€";

  const visible = plans.filter(
    (p) =>
      p.isActive !== false &&
      p.planType !== "free" &&
      Boolean(p.stripePriceId || p.stripePriceIds?.eur || p.stripePriceIds?.usd || p._id),
  );

  return visible.map((plan) => {
    const priceAmount = resolvePriceAmount(plan, currency);
    return {
      id: plan._id,
      name: plan.planName,
      duration: billingDurationLabel(plan.billingCycle),
      priceLabel: formatPlanPrice(priceAmount, currency),
      priceAmount,
      tagline: planTagline(plan),
      save: computeSaveBadge(plan, visible),
      planType: plan.planType,
      billingCycle: plan.billingCycle,
      features: plan.features?.[0] ?? null,
      currency,
      currencySymbol,
    };
  });
}

export function isSubscriptionPaid(
  current: CurrentSubscription | null | undefined,
): boolean {
  if (!current) return false;
  if (current.planType === "free") return false;
  const activeish =
    current.status === "active" || current.status === "pending";
  return (
    current.plan?.planType === "paid" ||
    (activeish && current.plan?.planType !== "free")
  );
}

export function isPlanCurrentlyActive(
  current: CurrentSubscription | null | undefined,
  planId: string,
  billingCycle: string,
  planName: string,
): boolean {
  if (
    !current ||
    (current.status !== "active" && current.status !== "pending")
  ) {
    return false;
  }
  if (current.stripePlanId && String(current.stripePlanId) === planId) return true;
  if (current.planName === billingCycle || current.planName === planName) {
    return true;
  }
  return current.plan?.planName === planName;
}

export function featureSummary(feature: PlanFeature | null): string[] {
  if (!feature) return [];
  const lines: string[] = [];
  if (feature.swipe?.type === "unlimited") {
    lines.push("Unlimited swipes");
  } else if (feature.swipe?.swipeCount) {
    lines.push(`${feature.swipe.swipeCount} swipes per day`);
  }
  if (feature.messaging) lines.push("Messaging included");
  if (feature.visibility) lines.push("Profile visibility boost");
  return lines;
}
