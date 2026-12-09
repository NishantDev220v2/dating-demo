"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import PremiumCheckoutForm from "@/components/premium/PremiumCheckoutForm";
import PremiumOrderSummary from "@/components/premium/PremiumOrderSummary";
import PremiumStripeProvider from "@/components/premium/PremiumStripeProvider";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { getAuthUser } from "@/lib/auth-session";
import { toastApiError, toastError, toastSuccess } from "@/lib/toast";
import {
  fetchCurrentSubscription,
  fetchSubscriptionPlans,
} from "@/lib/api/subscription";
import {
  isPlanCurrentlyActive,
  mapPlansToPremiumViews,
  type PremiumPlanView,
} from "@/lib/subscription-mappers";
import { useBillingCurrency } from "@/lib/hooks/use-billing-currency";
import { invalidateSidebarCache } from "@/lib/hooks/use-sidebar-data";

function PremiumCheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const planId = searchParams.get("planId");
  const currencyInfo = useBillingCurrency();

  const [plan, setPlan] = useState<PremiumPlanView | null>(null);
  const [loading, setLoading] = useState(true);
  const [billingEmail, setBillingEmail] = useState<string | null>(null);

  const loadCheckout = useCallback(async () => {
    if (!planId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [planList, currentSub] = await Promise.all([
        fetchSubscriptionPlans(),
        fetchCurrentSubscription(),
      ]);
      const views = mapPlansToPremiumViews(planList, currencyInfo);
      const selected = views.find((p) => p.id === planId) ?? null;

      if (
        selected &&
        isPlanCurrentlyActive(
          currentSub,
          selected.id,
          selected.billingCycle,
          selected.name,
        )
      ) {
        router.replace("/premium");
        return;
      }

      // Disallow downgrading from active annual to monthly
      const currentName = currentSub?.planName?.toLowerCase() ?? "";
      const isCurrentAnnual = currentName.includes("year") || currentName.includes("annual");
      const isTargetMonthly = selected?.billingCycle === "monthly" || selected?.name?.toLowerCase().includes("month");
      if (isCurrentAnnual && isTargetMonthly) {
        toastError("You are on an active Annual plan. Downgrades are not allowed.");
        router.replace("/premium");
        return;
      }

      setPlan(selected);
      setBillingEmail(getAuthUser()?.email ?? null);
    } catch (e) {
      toastApiError(e, "Could not load checkout.");
      setPlan(null);
    } finally {
      setLoading(false);
    }
  }, [planId, router]);

  useEffect(() => {
    void loadCheckout();
  }, [loadCheckout]);

  const handleSuccess = () => {
    invalidateSidebarCache({ emit: true });
    toastSuccess("Subscription upgraded successfully!");
    router.replace("/premium?success=1");
  };

  const pageTitle = useMemo(
    () => (plan ? `Checkout — ${plan.duration}` : "Checkout"),
    [plan],
  );

  if (!planId) {
    return (
      <CheckoutShell title="Checkout">
        <div className="py-16 text-center">
          <p className="text-sm text-text-secondary">No plan selected.</p>
          <Link
            href="/premium"
            className="mt-4 inline-block text-sm font-bold text-primary-rose hover:underline"
          >
            Back to plans
          </Link>
        </div>
      </CheckoutShell>
    );
  }

  return (
    <CheckoutShell title={pageTitle}>
      {/* ── Modern Checkout Header ── */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/premium"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-alt border border-border text-text-primary shadow-2xs hover:text-primary-rose hover:border-primary-rose/30 transition-all"
            aria-label="Back to plans"
          >
            <ChevronLeft size={18} className="stroke-[2.5]" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-text-primary font-display tracking-tight">
              Checkout &amp; Payment
            </h1>
            <p className="text-xs text-text-secondary font-medium mt-0.5">
              Finalize your subscription to unlock unlimited access
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 self-start sm:self-auto rounded-full bg-surface-alt border border-border px-3.5 py-1.5 shadow-2xs">
          <ShieldCheck size={14} className="text-[#2D7A4F] dark:text-[#6BCB95]" />
          <span className="text-[11px] font-bold text-text-secondary">Encrypted 256-bit Stripe Checkout</span>
        </div>
      </div>

      {loading ? (
        <p className="py-12 text-center text-sm text-text-secondary">
          Preparing checkout…
        </p>
      ) : !plan ? (
        <div className="py-12 text-center">
          <p className="text-sm text-text-secondary">This plan is not available.</p>
          <Link
            href="/premium"
            className="mt-4 inline-block text-sm font-bold text-primary-rose hover:underline"
          >
            Back to plans
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
          <PremiumOrderSummary plan={plan} currencyInfo={currencyInfo} />
          <div className="rounded-[28px] border border-outline bg-surface p-5 shadow-[0_12px_36px_rgba(194,89,63,0.08)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.28)] md:p-6">
            <PremiumStripeProvider>
              <PremiumCheckoutForm
                plan={plan}
                billingEmail={billingEmail}
                countryCode={currencyInfo.countryCode}
                onSuccess={handleSuccess}
              />
            </PremiumStripeProvider>
          </div>
        </div>
      )}
    </CheckoutShell>
  );
}

function CheckoutShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`${appShell.page} overflow-hidden`}>
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 right-0 h-[600px] w-[600px] rounded-full bg-primary-rose/5 blur-[100px] -translate-y-1/2 translate-x-1/4" />
      </div>
      <div className={appShell.layout}>
        <AppSidebar />
        <main className={appShell.main}>
          <TopBar showSearch={false} />
          <div className={`${appShell.scrollContent} lg:pt-0`}>
            <div className={appShell.mobileCardShell}>
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function PremiumCheckoutPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center text-sm text-text-secondary">
          Loading checkout…
        </div>
      }
    >
      <PremiumCheckoutContent />
    </Suspense>
  );
}
