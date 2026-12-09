"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  Sparkles,
  Heart,
  MessageCircle,
  ShieldCheck,
  Zap,
  Crown,
  Lock,
  ArrowRight,
} from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import PremiumStepIndicator from "@/components/premium/PremiumStepIndicator";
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
  featureSummary,
  isPlanCurrentlyActive,
  isSubscriptionPaid,
  mapPlansToPremiumViews,
  type PremiumPlanView,
} from "@/lib/subscription-mappers";
import { useBillingCurrency } from "@/lib/hooks/use-billing-currency";

const mainBenefits = [
  {
    icon: Heart,
    title: "Unlimited Likes",
    desc: "Express interest as much as you want without limits.",
  },
  {
    icon: Sparkles,
    title: "See Who Likes You",
    desc: "Unlock your Crush on You list and match instantly.",
  },
  {
    icon: Zap,
    title: "Weekly Standouts",
    desc: "Get prioritized in Standouts for more visibility.",
  },
  {
    icon: MessageCircle,
    title: "Priority Messaging",
    desc: "Your messages land at the top of their inbox.",
  },
  {
    icon: ShieldCheck,
    title: "Incognito Mode",
    desc: "Only be seen by people you've already liked.",
  },
  {
    icon: Lock,
    title: "Advanced Filters",
    desc: "Filter by lifestyle, education, and relationship goals.",
  },
];

const PLAN_STEPS = [
  { id: "plan", label: "Choose plan" },
  { id: "payment", label: "Payment" },
];

function PremiumPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currencyInfo = useBillingCurrency();

  const [plans, setPlans] = useState<PremiumPlanView[]>([]);
  const [current, setCurrent] = useState<CurrentSubscription | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const [planList, currentSub] = await Promise.all([
        fetchSubscriptionPlans(),
        fetchCurrentSubscription(),
      ]);
      const views = mapPlansToPremiumViews(planList, currencyInfo);
      setPlans(views);
      setCurrent(currentSub);

      if (views.length > 0) {
        const active = views.find((p) =>
          isPlanCurrentlyActive(currentSub, p.id, p.billingCycle, p.name),
        );
        const defaultPlan =
          active ??
          views.find((p) => p.billingCycle === "annual") ??
          views[0];
        setSelectedPlanId(defaultPlan.id);
      }
    } catch (e) {
      setPlans([]);
      setLoadFailed(true);
      toastApiError(e, "Could not load subscription plans.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const successToastShownRef = useRef(false);

  useEffect(() => {
    if (searchParams.get("success") === "1" && !successToastShownRef.current) {
      successToastShownRef.current = true;
      toastSuccess("Your subscription is now active.");
      router.replace("/everbond/premium", { scroll: false });
    }
  }, [searchParams, router]);

  const selectedPlan = useMemo(
    () => plans.find((p) => p.id === selectedPlanId) ?? null,
    [plans, selectedPlanId],
  );

  const hasPaidSubscription = isSubscriptionPaid(current);
  const activePlanId = plans.find((p) =>
    isPlanCurrentlyActive(current, p.id, p.billingCycle, p.name),
  )?.id;

  const handleContinueToCheckout = () => {
    if (!selectedPlanId || activePlanId === selectedPlanId) return;
    router.push(`/premium/checkout?planId=${encodeURIComponent(selectedPlanId)}`);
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

  return (
    <div className={`${appShell.page} overflow-hidden`}>
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-primary-rose/5 rounded-full blur-[120px] -translate-y-1/2 translate-x-1/4" />
        <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-secondary-coral/5 rounded-full blur-[100px] translate-y-1/2 -translate-x-1/4" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          <TopBar />

          <div className={`${appShell.scrollContent} lg:pt-0`}>
            <div className={appShell.mobileCardShell}>
            <div className="flex min-h-full flex-col overflow-hidden lg:flex-row">
              {/* Left: Branding & Benefits */}
              <div className="lg:w-[55%] p-5 md:p-8 lg:p-10 bg-gradient-to-br from-surface via-surface to-surface-alt/70 border-r border-outline flex flex-col">
                <Link
                  href="/discover"
                  className="group flex items-center gap-2 text-text-secondary hover:text-primary-rose transition-colors mb-6 md:mb-8 w-fit"
                >
                  <ChevronLeft
                    size={18}
                    className="group-hover:-translate-x-1 transition-transform"
                  />
                  <span className="text-xs font-semibold uppercase tracking-[0.2em]">
                    Back
                  </span>
                </Link>

                <div className="mb-6 md:mb-8">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="h-12 w-12 rounded-2xl bg-brand-gradient flex items-center justify-center shadow-xl shadow-primary-rose/20 text-[#FFFDF9] rotate-3">
                      <Crown size={24} />
                    </div>
                    <div>
                      <h1 className="text-2xl md:text-3xl font-semibold font-display tracking-tight leading-none">
                        Duple Match VIP
                      </h1>
                      <p className="text-xs font-semibold text-primary-rose mt-1 uppercase tracking-[0.2em]">
                        The Ultimate Experience
                      </p>
                    </div>
                  </div>
                  <h2 className="text-2xl md:text-4xl font-semibold font-display tracking-tight text-text-primary leading-tight mb-4 md:mb-6">
                    Unlock the tools to find <br />
                    your{" "}
                    <span className="italic text-transparent bg-clip-text bg-brand-gradient">
                      Perfect Connection
                    </span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                  {mainBenefits.map((b) => (
                    <div key={b.title} className="flex gap-4">
                      <div className="h-10 w-10 shrink-0 rounded-xl bg-surface border border-outline flex items-center justify-center text-primary-rose shadow-sm">
                        <b.icon size={20} />
                      </div>
                      <div>
                        <h4 className="text-[13px] font-semibold text-text-primary mb-1">
                          {b.title}
                        </h4>
                        <p className="text-[11px] text-text-secondary font-medium leading-relaxed">
                          {b.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 md:mt-auto pt-8 md:pt-10">
                  <div className="flex items-center gap-4 p-4 rounded-3xl bg-surface border border-outline shadow-sm">
                    <div className="h-10 w-10 rounded-full bg-[#2D7A4F]/12 flex items-center justify-center text-[#2D7A4F] dark:text-[#6BCB95]">
                      <ShieldCheck size={20} />
                    </div>
                    <p className="text-[10px] font-semibold text-text-secondary">
                      Safe &amp; Secure Payments.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right: Plan Selection */}
              <div className="flex-1 p-5 md:p-8 lg:p-10 flex flex-col">
                <div className="mb-6 md:mb-8">
                  <PremiumStepIndicator steps={PLAN_STEPS} currentIndex={0} />
                  <h3 className="text-xl font-semibold font-display tracking-tight text-text-primary mb-2 mt-4">
                    Select a Plan
                  </h3>
                  <p className="text-sm text-text-secondary font-medium">
                    Choose what works best for your dating goals. Payment is on
                    the next step.
                  </p>
                </div>

                {hasPaidSubscription && current?.currentPeriodEnd ? (
                  <p className="mb-4 text-xs font-medium text-text-secondary">
                    Current plan active
                    {current.planName ? ` (${current.planName})` : ""} until{" "}
                    {new Date(current.currentPeriodEnd).toLocaleDateString()}.
                  </p>
                ) : null}

                {loading ? (
                  <p className="py-12 text-center text-sm text-text-secondary">
                    Loading plans…
                  </p>
                ) : loadFailed ? (
                  <div className="py-12 text-center">
                    <p className="text-sm text-text-secondary">
                      Could not load plans.
                    </p>
                    <button
                      type="button"
                      onClick={() => void loadData()}
                      className="mt-3 text-sm font-bold text-primary-rose hover:underline"
                    >
                      Try again
                    </button>
                  </div>
                ) : plans.length === 0 ? (
                  <p className="py-12 text-center text-sm text-text-secondary">
                    No paid plans with Stripe pricing are available. Check that
                    plans in the admin dashboard have a Stripe price ID.
                  </p>
                ) : (
                  <div className="space-y-4 flex-1">
                    {plans.map((plan) => {
                      const isSelected = selectedPlanId === plan.id;
                      const isActive = activePlanId === plan.id;
                      const planFeatures = featureSummary(plan.features);

                      return (
                        <button
                          key={plan.id}
                          type="button"
                          disabled={isActive || actionLoading}
                          onClick={() => setSelectedPlanId(plan.id)}
                          className={`w-full relative flex items-center justify-between p-4 md:p-5 rounded-[32px] border-2 transition-all duration-300 group text-left ${
                            isActive
                              ? "border-[#2D7A4F]/40 bg-[#2D7A4F]/8 cursor-default"
                              : isSelected
                                ? "bg-surface border-primary-rose shadow-xl shadow-primary-rose/15"
                                : "bg-surface-dim/30 border-outline hover:border-primary-rose/30"
                          }`}
                        >
                          <div className="flex items-center gap-4 min-w-0">
                            <div
                              className={`h-6 w-6 shrink-0 rounded-full border-2 flex items-center justify-center transition-all ${
                                isSelected || isActive
                                  ? "border-primary-rose"
                                  : "border-outline"
                              }`}
                            >
                              {(isSelected || isActive) && (
                                <div className="h-3 w-3 rounded-full bg-primary-rose" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-base font-semibold text-text-primary font-display tracking-tight">
                                  {plan.duration}
                                </span>
                                <span className="text-[10px] font-semibold text-text-secondary uppercase tracking-wider">
                                  {plan.name}
                                </span>
                                {plan.save && (
                                  <span className="bg-primary-rose text-[#FFFDF9] text-[9px] font-semibold px-2 py-0.5 rounded-full">
                                    {plan.save}
                                  </span>
                                )}
                                {isActive && (
                                  <span className="bg-[#2D7A4F] text-[#FFFDF9] text-[9px] font-semibold px-2 py-0.5 rounded-full">
                                    ACTIVE
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] font-bold text-text-secondary uppercase tracking-wider mt-0.5">
                                {plan.tagline}
                              </p>
                              {planFeatures.length > 0 && (
                                <p className="text-[10px] text-text-secondary mt-1 truncate">
                                  {planFeatures.join(" · ")}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="text-right shrink-0 pl-3">
                            <div className="text-2xl font-semibold text-text-primary font-display tracking-tight">
                              {plan.priceLabel}
                            </div>
                            {plan.billingCycle === "monthly" && (
                              <span className="text-[10px] font-bold text-text-secondary">
                                /mo
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-8 space-y-4">
                  <button
                    type="button"
                    disabled={
                      !selectedPlan ||
                      loading ||
                      actionLoading ||
                      activePlanId === selectedPlanId
                    }
                    onClick={handleContinueToCheckout}
                    className="flex h-[50px] w-full items-center justify-center gap-3 rounded-full bg-brand-gradient text-sm font-semibold tracking-wide text-[#FFFDF9] shadow-[0_12px_36px_rgba(194,89,63,0.28)] transition-all hover:brightness-[1.03] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none md:h-[58px] md:text-base"
                  >
                    {activePlanId === selectedPlanId
                      ? "Current Plan"
                      : "Continue to Payment"}{" "}
                    {activePlanId !== selectedPlanId && (
                      <ArrowRight size={18} />
                    )}
                  </button>

                  {hasPaidSubscription && (
                    <button
                      type="button"
                      onClick={() => void handleCancel()}
                      disabled={actionLoading || loading}
                      className="w-full rounded-2xl border border-outline bg-surface py-3.5 text-sm font-semibold text-text-primary transition-colors hover:bg-surface-dim disabled:opacity-50"
                    >
                      {actionLoading
                        ? "Cancelling…"
                        : "Cancel Subscription"}
                    </button>
                  )}
                </div>

                <p className="mt-8 text-[10px] text-center text-text-secondary font-medium leading-relaxed opacity-60">
                  Subscriptions renew automatically at the selected price until
                  cancelled. Manage your subscription from this page.
                </p>
              </div>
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
