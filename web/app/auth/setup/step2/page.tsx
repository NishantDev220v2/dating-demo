"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Check, Heart } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import { authForm } from "@/lib/auth-form-styles";
import { completeProfileStep2 } from "@/lib/api/profile";
import { fetchMaritalStatuses } from "@/lib/api/reference";
import { ApiError } from "@/lib/api/client";
import { clearAuthSession } from "@/lib/auth-session";
import { getSetupProgressForRoute } from "@/lib/setup-steps";
import { findOptionId } from "@/lib/setup-utils";
import { clearSetupDraft, useSetupDraft } from "@/lib/hooks/use-setup-draft";

const STEP_PROGRESS = getSetupProgressForRoute(2);
const OPTIONS = [
  "Single",
  "Single with kid(s)",
  "Divorced",
  "Divorced with kid(s)",
  "Widowed",
  "Widowed with kid(s)",
];

export default function RelationshipStatusScreen() {
  const router = useRouter();
  const [draft, patchDraft] = useSetupDraft();
  const [selected, setSelected] = useState<string | null>(null);
  const [maritalStatuses, setMaritalStatuses] = useState<
    { _id: string; name: string }[]
  >([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Restore draft on mount
  useEffect(() => {
    if (draft.step2?.maritalStatus) setSelected(draft.step2.maritalStatus);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchMaritalStatuses()
      .then((items) =>
        setMaritalStatuses(
          items.map((m) => ({ _id: m._id, name: m.name ?? "" })),
        ),
      )
      .catch(() => {});
  }, []);

  const handleNext = async () => {
    if (!selected) return;
    const id = findOptionId(maritalStatuses, selected, "name");
    if (!id) {
      setError("Invalid option. Please try again.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      await completeProfileStep2({ maritalStatus: id });
      router.push("/auth/setup/step4");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to save.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOutAndExit = async () => {
    setIsSubmitting(true);
    try {
      clearSetupDraft();
      await clearAuthSession();
      router.push("/auth");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="app-shell flex w-full flex-col overflow-hidden overscroll-none bg-background text-text-primary selection:bg-primary-rose/20 selection:text-primary-rose md:flex-row">
      <section className="relative hidden shrink-0 overflow-hidden md:block md:h-full md:min-h-0 md:w-[60%]">
        <Image
          src={authForm.setupHeroImage}
          alt="Relationship status"
          fill
          priority
          className="object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#14100E]/85 via-[#14100E]/30 to-[#14100E]/30 md:from-[#14100E]/82 md:via-[#14100E]/25 md:to-[#14100E]/35"
          aria-hidden
        />



        <div className="relative z-10 flex h-full min-h-0 flex-col justify-between p-5 text-[#FBF8F3] md:h-full md:min-h-0 md:p-8 lg:p-10 xl:p-12">
          <div className="flex items-center">
            <AppLogo variant="lockup" tone="light" />
          </div>
          <div className="mt-4 max-w-xl pb-1 md:mt-0 md:pb-2">
            <h1 className="font-display text-3xl font-semibold leading-[1.06] tracking-tight sm:text-4xl md:text-[clamp(2.25rem,4vw,3.5rem)] lg:text-[clamp(2.5rem,3.8vw,4rem)]">
              Crafting your <span className="italic font-normal text-[#FBA92A]">personal story.</span>
            </h1>
            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-[#F5EFE6]/85 md:mt-3 md:text-base">
              Your interests, relationship goals, and bio highlight the dynamic individual you are. Let your intentions speak clearly.
            </p>
          </div>
        </div>
      </section>

      <section className={authForm.panelScroll}>
        {/* Ambient Decorative Edge Shapes */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full bg-primary-rose/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-44 w-44 rounded-full bg-secondary-coral/15 blur-3xl" />

        <div className={authForm.setupCard}>
          <div className={authForm.setupHeader}>
            <div className="mb-3 md:mb-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className={authForm.progressLabel}>
                  {STEP_PROGRESS.label}
                </span>
                <div className="flex items-center gap-2.5">
                  <span className={authForm.progressMeta}>
                    {STEP_PROGRESS.percent}% Complete
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOutAndExit}
                    disabled={isSubmitting}
                    className="text-[10px] font-bold uppercase tracking-wider text-text-secondary hover:text-[#9A3412] dark:hover:text-[#FB923C] transition-colors"
                    title="Log out and use a different account"
                  >
                    Log Out
                  </button>
                </div>
              </div>
              <div className={authForm.progressTrack}>
                <div
                  className={authForm.progressFill}
                  style={{ width: STEP_PROGRESS.width }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className={authForm.stepTitle}>
                Relationship Status
              </h2>
              <p className={authForm.stepSubtitle}>
                Tell us where you are in your journey.
              </p>
            </div>
          </div>

          <div className={authForm.setupBody}>
            <div className="space-y-2 md:space-y-2.5">
              {OPTIONS.map((item) => {
                const isActive = selected === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setSelected(item);
                      patchDraft({ step2: { maritalStatus: item } });
                    }}
                    className={authForm.optionBtn(isActive)}
                  >
                    <span className={authForm.optionLabel(isActive)}>
                      {item}
                    </span>
                    <div className={authForm.optionRadio(isActive)}>
                      <div
                        className={`rounded-full bg-brand-gradient transition-opacity ${
                          isActive
                            ? "h-2.5 w-2.5 opacity-100 md:h-3 md:w-3"
                            : "h-2 w-2 opacity-0 group-hover:opacity-40 md:h-2.5 md:w-2.5"
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className={authForm.setupFooter}>
            {error && (
              <p className="mb-2 text-center text-[10px] font-semibold text-[#9A3412] dark:text-[#FB923C] md:text-[11px]">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={handleNext}
              disabled={!selected || isSubmitting}
              className={`${authForm.btnSetupNext} ${!selected || isSubmitting ? "pointer-events-none opacity-50" : ""}`}
            >
              {isSubmitting ? "Saving…" : "Next"}
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
            <div className="mt-3 text-center">
              <Link
                href="/auth/setup"
                className={authForm.exitLink}
              >
                Go Back
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
