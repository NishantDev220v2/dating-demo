import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest } from "@/lib/api/client";

export type PlanFeature = {
  swipe?: { type: string; swipeCount?: number };
  messaging?: boolean;
  visibility?: boolean;
};

export type SubscriptionPlan = {
  _id: string;
  planName: string;
  price: number;
  /** Per-currency prices (optional — falls back to `price`). */
  pricesByCurrency?: {
    usd?: number;
    gbp?: number;
    eur?: number;
  };
  billingCycle: "monthly" | "annual" | "none" | string;
  planType: "free" | "paid" | string;
  features?: PlanFeature[];
  /** Legacy USD-only Stripe Price ID. */
  stripePriceId?: string | null;
  /** Multi-currency Stripe Price IDs. */
  stripePriceIds?: {
    usd?: string | null;
    gbp?: string | null;
    eur?: string | null;
  };
  isActive?: boolean;
};

export type CurrentSubscription = {
  planName?: string;
  status?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  lastPaymentDate?: string;
  lastPaymentStatus?: string;
  stripePlanId?: string;
  plan?: {
    planType?: string;
    planName?: string;
  };
  planType?: string;
};

export type UpgradeSubscriptionResult = {
  subscriptionId?: string;
  planName?: string;
  status?: string;
  clientSecret?: string | null;
  stripePlanId?: string;
};

export async function fetchStripePublishableKey(): Promise<string | null> {
  const res = await apiRequest<{ publishableKey: string }>(
    ENDPOINTS.SUBSCRIPTION_STRIPE_CONFIG,
    { auth: true },
  );
  return res.data?.publishableKey?.trim() || null;
}

export async function fetchSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const res = await apiRequest<SubscriptionPlan[]>(ENDPOINTS.SUBSCRIPTION_PLANS, {
    auth: true,
  });
  return res.data ?? [];
}

export async function fetchCurrentSubscription(): Promise<CurrentSubscription | null> {
  const res = await apiRequest<CurrentSubscription | null>(
    ENDPOINTS.SUBSCRIPTION_CURRENT,
    { auth: true },
  );
  return res.data ?? null;
}

export async function upgradeSubscription(
  newPlanId: string,
  paymentMethodId: string,
  /** ISO 3166-1 alpha-2 country code used to select the correct Stripe currency. */
  countryCode?: string | null,
): Promise<UpgradeSubscriptionResult> {
  const res = await apiRequest<UpgradeSubscriptionResult>(
    ENDPOINTS.SUBSCRIPTION_UPGRADE,
    {
      method: "POST",
      auth: true,
      body: JSON.stringify({ newPlanId, paymentMethodId, countryCode: countryCode || "US" }),
    },
  );
  return res.data ?? {};
}

export async function syncSubscription(): Promise<{ isPremium: boolean; status: string } | null> {
  const res = await apiRequest<{ isPremium: boolean; status: string }>(
    ENDPOINTS.SUBSCRIPTION_SYNC,
    {
      method: "POST",
      auth: true,
    },
  );
  return res.data ?? null;
}

export async function cancelSubscription(): Promise<void> {
  await apiRequest<unknown>(ENDPOINTS.SUBSCRIPTION_CANCEL, {
    method: "POST",
    auth: true,
  });
}
