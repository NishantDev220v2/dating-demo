"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Crown,
  Send,
  Check,
  X,
  Calendar,
  Infinity as InfinityIcon,
  Flame,
  Star,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { toastApiError, toastSuccess } from "@/lib/toast";
import {
  cancelSubscription,
  fetchCurrentSubscription,
  fetchSubscriptionPlans,
  type CurrentSubscription,
} from "@/lib/api/subscription";
import {
  isPlanCurrentlyActive,
  isSubscriptionPaid,
  mapPlansToPremiumViews,
  type PremiumPlanView,
} from "@/lib/subscription-mappers";
import { useBillingCurrency } from "@/lib/hooks/use-billing-currency";
import { invalidateSidebarCache, useSidebarData } from "@/lib/hooks/use-sidebar-data";

function formatPlanDate(dateStr?: string | number | Date | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function PremiumPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currencyInfo = useBillingCurrency();
  const { user: sidebarUser } = useSidebarData();

  const [plans, setPlans] = useState<PremiumPlanView[]>([]);
  const [current, setCurrent] = useState<CurrentSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [planList, currentSub] = await Promise.all([
        fetchSubscriptionPlans().catch(() => []),
        fetchCurrentSubscription().catch(() => null),
      ]);
      const views = mapPlansToPremiumViews(planList, currencyInfo);
      setPlans(views);
      setCurrent(currentSub);
    } catch (e) {
      setPlans([]);
      toastApiError(e, "Could not load subscription plans.");
    } finally {
      setLoading(false);
    }
  }, [currencyInfo]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const successToastShownRef = useRef(false);
  useEffect(() => {
    if (searchParams.get("success") === "1" && !successToastShownRef.current) {
      successToastShownRef.current = true;
      invalidateSidebarCache({ emit: true });
      toastSuccess("Your subscription is now active.");
      router.replace("/premium", { scroll: false });
    }
  }, [searchParams, router]);

  const hasPaidSubscription = useMemo(() => {
    return isSubscriptionPaid(current) || Boolean(sidebarUser?.isPremium);
  }, [current, sidebarUser?.isPremium]);

  // Find monthly & yearly plans or provide standard display defaults
  const monthlyPlan = useMemo(() => {
    return (
      plans.find((p) => p.billingCycle === "monthly") ??
      plans.find((p) => p.name.toLowerCase().includes("month")) ??
      null
    );
  }, [plans]);

  const yearlyPlan = useMemo(() => {
    return (
      plans.find((p) => p.billingCycle === "annual") ??
      plans.find((p) => p.name.toLowerCase().includes("year")) ??
      null
    );
  }, [plans]);

  // Determine active plan
  const activePlanId = useMemo(() => {
    if (!hasPaidSubscription) return null;
    return (
      plans.find((p) =>
        isPlanCurrentlyActive(current, p.id, p.billingCycle, p.name),
      )?.id ?? null
    );
  }, [hasPaidSubscription, plans, current]);

  const isMonthlyActive = useMemo(() => {
    if (!hasPaidSubscription) return false;
    if (monthlyPlan && activePlanId === monthlyPlan.id) return true;
    const name = current?.planName?.toLowerCase() ?? "";
    return name.includes("month");
  }, [hasPaidSubscription, monthlyPlan, activePlanId, current?.planName]);

  const isYearlyActive = useMemo(() => {
    if (!hasPaidSubscription) return false;
    if (yearlyPlan && activePlanId === yearlyPlan.id) return true;
    const name = current?.planName?.toLowerCase() ?? "";
    return name.includes("year") || name.includes("annual") || (!isMonthlyActive && hasPaidSubscription);
  }, [hasPaidSubscription, yearlyPlan, activePlanId, current?.planName, isMonthlyActive]);

  const activeCurrencySymbol = useMemo(() => {
    return (
      monthlyPlan?.currencySymbol ||
      yearlyPlan?.currencySymbol ||
      currencyInfo?.symbol ||
      "€"
    );
  }, [monthlyPlan?.currencySymbol, yearlyPlan?.currencySymbol, currencyInfo?.symbol]);

  const handleSubscribe = (targetPlan: PremiumPlanView | null, fallbackCycle: "monthly" | "annual") => {
    if (targetPlan) {
      router.push(`/premium/checkout?planId=${encodeURIComponent(targetPlan.id)}`);
      return;
    }
    const fallbackId = plans[0]?.id;
    if (fallbackId) {
      router.push(`/premium/checkout?planId=${encodeURIComponent(fallbackId)}`);
    } else {
      router.push(`/premium/checkout?cycle=${fallbackCycle}`);
    }
  };

  const handleCancel = async () => {
    if (
      !window.confirm(
        "Cancel your subscription? You will keep access until the end of the current billing period.",
      )
    ) {
      return;
    }
    setActionLoading(true);
    try {
      await cancelSubscription();
      toastSuccess(
        "Subscription cancelled. Access continues until the end of your billing period.",
      );
      await loadData();
    } catch (e) {
      toastApiError(e, "Could not cancel subscription. Try again.");
    } finally {
      setActionLoading(false);
    }
  };

  const today = useMemo(() => new Date(), []);
  const nextYear = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d;
  }, []);

  const startDateFormatted = useMemo(() => {
    if (current?.currentPeriodStart) return formatPlanDate(current.currentPeriodStart);
    if (current?.lastPaymentDate) return formatPlanDate(current.lastPaymentDate);
    return formatPlanDate(today);
  }, [current, today]);

  const endDateFormatted = useMemo(() => {
    if (current?.currentPeriodEnd) return formatPlanDate(current.currentPeriodEnd);
    return formatPlanDate(nextYear);
  }, [current, nextYear]);

  return (
    <div className={`${appShell.page} overflow-hidden`}>
      {/* Background ambient accents */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary-rose/5 rounded-full blur-[140px] -translate-y-1/3 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-secondary-coral/5 rounded-full blur-[120px] translate-y-1/3 -translate-x-1/4" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          {/* TopBar without the search bar on pricing page */}
          <TopBar showSearch={false} />

          <div className={`${appShell.scrollContent} px-3 sm:px-6 lg:px-8 py-3 sm:py-6 lg:py-8`}>
            <div className="max-w-5xl mx-auto w-full space-y-6">
              
              {/* ── Plan Cards ── */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6 items-stretch justify-items-center w-full pt-1">
                
                {/* 1. Free Plan Card */}
                <div
                  className={`w-full max-w-[340px] rounded-[28px] p-6 sm:p-7 flex flex-col justify-between bg-surface transition-all duration-300 shadow-sm hover:shadow-lg ${
                    !hasPaidSubscription
                      ? "border-2 border-primary-rose/90 relative ring-4 ring-primary-rose/20"
                      : "border border-border hover:border-primary-rose/30"
                  }`}
                >
                  <div>
                    {/* Top Icon & Current Badge */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-12 w-12 rounded-2xl bg-primary-rose/10 text-primary-rose flex items-center justify-center shadow-inner">
                        <Send size={22} className="ml-0.5 rotate-[-20deg]" />
                      </div>
                      {!hasPaidSubscription && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary-rose/10 border border-primary-rose/30 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-primary-rose shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                          <span>Current Plan</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-2xl font-semibold text-text-primary font-display tracking-tight">Free Plan</h3>
                    <p className="text-xs text-text-secondary font-medium mt-1 mb-6">
                      Get started with Duple Match
                    </p>

                    {/* Features Comparison */}
                    <div className="space-y-3.5 mb-6">
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">10 Likes / Day &amp; Unlimited Favourites</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">24h Free Chat After Match</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">View 1 Crush Profile Only</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-surface-alt text-text-muted flex items-center justify-center shrink-0">
                          <X size={11} strokeWidth={2.5} />
                        </span>
                        <span className="text-xs font-medium text-text-muted">Unlock All Admirers &amp; Standouts</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-border mt-auto">
                    <div className="text-center mb-4">
                      <span className="text-3xl sm:text-4xl font-semibold text-text-primary font-display tracking-tight">
                        {activeCurrencySymbol}0
                      </span>
                      <span className="text-xs font-bold text-text-muted block mt-0.5">Forever</span>
                    </div>

                    {!hasPaidSubscription ? (
                      <div className="w-full py-3.5 rounded-full bg-primary-rose/10 border border-primary-rose/30 text-primary-rose text-xs font-black tracking-wider uppercase text-center cursor-default shadow-2xs">
                        Current Plan
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="w-full py-3 rounded-full bg-surface-alt text-text-muted text-xs font-bold tracking-wider uppercase text-center cursor-not-allowed border border-border">
                          Free Tier
                        </div>
                        <p className="text-[10px] font-medium text-text-muted text-center">
                          Active paid subscription
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. Premium For A MONTH Card */}
                <div
                  className={`w-full max-w-[340px] rounded-[28px] p-6 sm:p-7 flex flex-col justify-between bg-surface transition-all duration-300 shadow-sm hover:shadow-lg ${
                    isMonthlyActive
                      ? "border-2 border-primary-rose shadow-md relative ring-4 ring-primary-rose/20"
                      : "border border-border hover:border-primary-rose/30"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-12 w-12 rounded-2xl bg-secondary-coral/15 text-secondary-coral flex items-center justify-center shadow-inner">
                        <Crown size={22} className="fill-secondary-coral text-secondary-coral" />
                      </div>
                      {isMonthlyActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#2D7A4F]/10 border border-[#2D7A4F]/30 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#2D7A4F] dark:text-[#6BCB95] shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                          <span>Subscribed</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-2xl font-semibold text-text-primary font-display tracking-tight">
                      {monthlyPlan?.name || "Premium For A MONTH"}
                    </h3>
                    <p className="text-xs text-text-secondary font-medium mt-1 mb-2">
                      Best for short-term connections
                    </p>

                    {/* Active Plan Info directly on card */}
                    {isMonthlyActive && (
                      <div className="flex items-center gap-1.5 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1.5 text-[11px] font-bold text-emerald-400 shadow-2xs">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        <span>Active Plan · Renews {endDateFormatted}</span>
                      </div>
                    )}

                    {/* Features List */}
                    <div className="space-y-3.5 mb-6">
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">Unlimited swipes &amp; likes</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">Unlimited messaging &amp; photos</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">Higher visibility &amp; events</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-border mt-auto">
                    <div className="text-center mb-4">
                      <span className="text-3xl sm:text-4xl font-semibold text-text-primary font-display tracking-tight">
                        {monthlyPlan?.priceLabel || `${activeCurrencySymbol}9.99`}
                      </span>
                      <span className="text-xs font-bold text-text-muted ml-1">/ month</span>
                    </div>

                    {isMonthlyActive ? (
                      <div className="w-full py-3.5 rounded-full bg-[#2D7A4F]/10 border border-[#2D7A4F]/30 text-[#2D7A4F] dark:text-[#6BCB95] text-xs font-semibold tracking-wider uppercase text-center cursor-default shadow-2xs">
                        Current Plan · Active
                      </div>
                    ) : isYearlyActive ? (
                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled
                          className="w-full py-3.5 rounded-full bg-surface-alt text-text-muted text-xs font-bold tracking-wider uppercase text-center cursor-not-allowed border border-border"
                        >
                          Cannot Downgrade
                        </button>
                        <p className="text-[11px] font-semibold text-secondary-coral bg-secondary-coral/10 border border-secondary-coral/30 rounded-xl px-2.5 py-1.5 text-center flex items-center justify-center gap-1.5 shadow-2xs">
                          <AlertTriangle size={13} className="shrink-0 text-secondary-coral" />
                          <span>Cannot downgrade from active Annual plan</span>
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSubscribe(monthlyPlan, "monthly")}
                        disabled={actionLoading}
                        className="w-full py-3.5 rounded-full bg-brand-gradient text-[#FFFDF9] text-xs font-semibold tracking-wider uppercase text-center hover:brightness-[1.03] hover:shadow-lg hover:shadow-primary-rose/25 active:scale-[0.98] transition-all shadow-md shadow-primary-rose/20"
                      >
                        Subscribe
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Premium For A YEAR Card (Hero / Best Value Card) */}
                <div
                  className={`w-full max-w-[340px] md:col-span-2 xl:col-span-1 md:max-w-[380px] xl:max-w-[340px] rounded-[28px] p-6 sm:p-7 flex flex-col justify-between bg-surface transition-all duration-300 relative border-2 border-primary-rose shadow-lg ring-4 ring-primary-rose/20 ${
                    isYearlyActive ? "ring-emerald-500/20 border-emerald-500" : ""
                  }`}
                >
                  {/* Top-Right "Best Value" Badge */}
                  <div className="absolute -top-3.5 right-6 inline-flex items-center gap-1.5 rounded-full bg-brand-gradient text-[#FFFDF9] px-3.5 py-1 text-xs font-semibold shadow-md shadow-primary-rose/25 tracking-wide uppercase">
                    <Flame size={12} className="fill-white" />
                    <span>Best Value</span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="h-12 w-12 rounded-2xl bg-secondary-coral/15 text-secondary-coral flex items-center justify-center shadow-inner">
                        <Crown size={22} className="fill-secondary-coral text-secondary-coral" />
                      </div>
                      {isYearlyActive && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#2D7A4F]/10 border border-[#2D7A4F]/30 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#2D7A4F] dark:text-[#6BCB95] shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                          <span>Subscribed</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-2xl font-semibold text-text-primary font-display tracking-tight">
                      {yearlyPlan?.name || "Premium For A YEAR"}
                    </h3>
                    <p className="text-xs text-text-secondary font-medium mt-1 mb-2">
                      Best value for serious connections
                    </p>

                    {/* Active Plan Info directly on card */}
                    {isYearlyActive && (
                      <div className="flex items-center gap-1.5 mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1.5 text-[11px] font-bold text-emerald-400 shadow-2xs">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                        <span>Active Plan · Renews {endDateFormatted}</span>
                      </div>
                    )}

                    {/* Features List */}
                    <div className="space-y-3.5 mb-6">
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">Unlimited swipes &amp; likes</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">Unlimited messaging &amp; photos</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 rounded-full bg-brand-gradient text-[#FFFDF9] flex items-center justify-center shrink-0 shadow-2xs">
                          <Check size={11} strokeWidth={3} />
                        </span>
                        <span className="text-xs font-semibold text-text-primary">Higher visibility &amp; events</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-5 border-t border-border mt-auto">
                    <div className="text-center mb-4">
                      <div>
                        <span className="text-3xl sm:text-4xl font-semibold text-text-primary font-display tracking-tight">
                          {yearlyPlan?.priceLabel || `${activeCurrencySymbol}99.90`}
                        </span>
                        <span className="text-xs font-bold text-text-muted ml-1">/ year</span>
                      </div>
                      <span className="text-xs font-black text-primary-rose uppercase tracking-wider block mt-1">
                        {yearlyPlan?.save || "Save 17%"}
                      </span>
                    </div>

                    {isYearlyActive ? (
                      <div className="w-full py-3.5 rounded-full bg-[#2D7A4F]/10 border border-[#2D7A4F]/30 text-[#2D7A4F] dark:text-[#6BCB95] text-xs font-semibold tracking-wider uppercase text-center cursor-default shadow-2xs">
                        Current Plan · Active
                      </div>
                    ) : isMonthlyActive ? (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          onClick={() => handleSubscribe(yearlyPlan, "annual")}
                          disabled={actionLoading}
                          className="w-full py-3.5 rounded-full bg-brand-gradient text-[#FFFDF9] text-xs font-semibold tracking-wider uppercase text-center hover:brightness-[1.03] hover:shadow-lg hover:shadow-primary-rose/25 active:scale-[0.98] transition-all shadow-md shadow-primary-rose/20"
                        >
                          Upgrade to Annual
                        </button>
                        <p className="text-[10px] font-bold text-center text-emerald-500">
                          Upgrade &amp; save 17%
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSubscribe(yearlyPlan, "annual")}
                        disabled={actionLoading}
                        className="w-full py-3.5 rounded-full bg-brand-gradient text-[#FFFDF9] text-xs font-semibold tracking-wider uppercase text-center hover:brightness-[1.03] hover:shadow-lg hover:shadow-primary-rose/25 active:scale-[0.98] transition-all shadow-md shadow-primary-rose/20"
                      >
                        Subscribe
                      </button>
                    )}
                  </div>
                </div>

              </div>

              {/* ── Security Trust Seal ── */}
              <div className="pt-3 flex flex-col items-center gap-2 text-center">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary bg-surface/90 border border-border px-4 py-2 rounded-full shadow-sm">
                  <ShieldCheck size={15} className="text-emerald-500" />
                  <span>Safe &amp; secure payment processing with Stripe · Cancel anytime</span>
                </div>

                {hasPaidSubscription && (
                  <button
                    type="button"
                    onClick={() => void handleCancel()}
                    disabled={actionLoading || loading}
                    className="text-xs font-bold text-text-muted hover:text-[#9A3412] transition-colors underline pt-1"
                  >
                    {actionLoading ? "Cancelling…" : "Cancel Subscription"}
                  </button>
                )}
              </div>

            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function PremiumPage() {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-dvh w-full items-center justify-center bg-background text-sm text-text-secondary"
          aria-busy
          aria-label="Loading subscription plans"
        >
          Loading…
        </div>
      }
    >
      <PremiumPageContent />
    </Suspense>
  );
}
