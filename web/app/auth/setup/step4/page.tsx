"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import AppLogo from "@/components/AppLogo";
import { authForm } from "@/lib/auth-form-styles";
import { completeProfileStep4 } from "@/lib/api/profile";
import { fetchGenders } from "@/lib/api/reference";
import { ApiError } from "@/lib/api/client";
import { clearAuthSession } from "@/lib/auth-session";
import { getSetupProgressForRoute } from "@/lib/setup-steps";
import { mapUiGenderToId } from "@/lib/setup-utils";
import { clearSetupDraft, useSetupDraft } from "@/lib/hooks/use-setup-draft";

const STEP_PROGRESS = getSetupProgressForRoute(4);
const GENDER_OPTIONS = ["Non-binary", "Male", "Female", "Other"];

export default function InterestedInScreen() {
  const router = useRouter();
  const [draft, patchDraft] = useSetupDraft();
  const [selected, setSelected] = useState<string | null>(null);
  const [genders, setGenders] = useState<{ _id: string; name: string }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Restore draft on mount
  useEffect(() => {
    if (draft.step4?.interestedGender) setSelected(draft.step4.interestedGender);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchGenders()
      .then((items) =>
        setGenders(items.map((g) => ({ _id: g._id, name: g.name ?? "" }))),
      )
      .catch(() => {});
  }, []);

  const handleNext = async () => {
    if (!selected) return;
    const id = mapUiGenderToId(genders, selected);
    if (!id) {
      setError("Invalid option. Please try again.");
      return;
    }
    setIsSubmitting(true);
    setError("");
    try {
      await completeProfileStep4({ interestedGender: id });
      router.push("/auth/setup/step5");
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
          alt="Interested in"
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
              Who you want to meet shapes{" "}
              <span className="italic font-normal text-[#FBA92A]">who you discover</span>.
            </h1>
            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-[#F5EFE6]/85 md:mt-3 md:text-base md:hidden">
              Tell us who you&apos;re interested in so we can show you more
              relevant matches.
            </p>
            <p className="mt-2 hidden max-w-md text-sm leading-relaxed text-[#F5EFE6]/88 md:mt-4 md:block md:text-base">
              Tell us who you&apos;re interested in so we can show you more
              relevant matches.
            </p>
            <div className="mt-4 hidden border-l-2 border-[#FBA92A]/60 pl-5 md:mt-6 md:block">
              <p className="font-amoura-editorial text-sm leading-relaxed text-[#F5EFE6]/85 md:text-base">
                &ldquo;The right connection starts with knowing who you&apos;re
                open to meeting.&rdquo;
              </p>
              <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.25em] text-[#F5EFE6]/60 md:text-[11px]">
                — Duple Match
              </p>
            </div>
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
                  className="h-full rounded-full bg-brand-gradient transition-all duration-1000 ease-out"
                  style={{ width: STEP_PROGRESS.width }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className={authForm.stepTitle}>
                Who are you interested in seeing?
              </h2>
              <p className={authForm.stepSubtitle}>
                Select the gender you&apos;d like to discover on Duple Match.
              </p>
            </div>
          </div>

          <div className={authForm.setupBody}>
            <div className="space-y-2 md:space-y-2.5">
              {GENDER_OPTIONS.map((option) => {
                const isActive = selected === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setSelected(option);
                      patchDraft({ step4: { interestedGender: option } });
                    }}
                    className={`group flex w-full items-center justify-between rounded-full border-2 px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.99] md:px-4 md:py-3 ${
                      isActive
                        ? "border-primary-rose/60 bg-primary-rose/5 shadow-sm"
                        : "border-outline bg-surface-dim/80 hover:border-primary-rose/30 hover:bg-primary-rose/5"
                    }`}
                  >
                    <span
                      className={authForm.optionLabel(isActive)}
                    >
                      {option}
                    </span>
                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all md:h-6 md:w-6 ${
                        isActive ? "border-primary-rose/60 bg-surface" : "border-outline group-hover:border-primary-rose"
                      }`}
                    >
                      <div
                        className={`rounded-full transition-opacity md:h-2.5 md:w-2.5 ${
                          isActive
                            ? "h-2 w-2 bg-primary-rose opacity-100 md:h-2.5"
                            : "h-2 w-2 bg-primary-rose opacity-0 group-hover:opacity-40"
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
                href="/auth/setup/step2"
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
