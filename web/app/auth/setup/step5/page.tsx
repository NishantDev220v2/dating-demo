"use client";

import Image from "next/image";
import Link from "next/link";
import { authForm } from "@/lib/auth-form-styles";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import { completeProfileStep5 } from "@/lib/api/profile";
import { fetchLookingForOptions } from "@/lib/api/reference";
import { ApiError } from "@/lib/api/client";
import { clearAuthSession } from "@/lib/auth-session";
import { getSetupProgressForRoute } from "@/lib/setup-steps";
import { mapUiLookingForToId } from "@/lib/setup-utils";
import { clearSetupDraft, useSetupDraft } from "@/lib/hooks/use-setup-draft";

const STEP_PROGRESS = getSetupProgressForRoute(5);
const OPTIONS = [
  {
    title: "Casual Dating",
    desc: "Relaxed exploration.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 15.546c-.523 0-1.046.151-1.5.454a2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0 2.704 2.704 0 00-3 0 2.704 2.704 0 01-3 0A1.742 1.742 0 013 15.546M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
    ),
  },
  {
    title: "Friendship",
    desc: "Meaningful connections.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
    ),
  },
  {
    title: "Long-term",
    desc: "Building a future.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    ),
  },
  {
    title: "Marriage",
    desc: "Life-long commitment.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V6a4 4 0 00-4-4H5.45a4 4 0 00-3.393 6.11l6.046 9.178A2 2 0 0010 18h4a2 2 0 001.897-1.712L17.945 8H12z" />
    ),
  },
  {
    title: "Open",
    desc: "Non-monogamous bonds.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
    ),
  },
  {
    title: "Short-term Fun",
    desc: "Memories and laughs.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    ),
  },
];

export default function RelationshipGoalScreen() {
  const router = useRouter();
  const [draft, patchDraft] = useSetupDraft();
  const [selected, setSelected] = useState<string[]>([]);
  const [lookingForOptions, setLookingForOptions] = useState<
    { _id: string; option: string }[]
  >([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Restore draft on mount
  useEffect(() => {
    if (draft.step5?.lookingFor?.length) setSelected(draft.step5.lookingFor);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchLookingForOptions()
      .then((items) =>
        setLookingForOptions(
          items.map((o) => ({ _id: o._id, option: o.option ?? o.name ?? "" })),
        ),
      )
      .catch(() => {});
  }, []);

  const toggleSelected = (title: string) => {
    setSelected((prev) => {
      const next = prev.includes(title)
        ? prev.filter((item) => item !== title)
        : [...prev, title];
      patchDraft({ step5: { lookingFor: next } });
      return next;
    });
    if (error) setError("");
  };

  const handleNext = async () => {
    if (selected.length === 0) return;

    const ids = selected
      .map((title) => mapUiLookingForToId(lookingForOptions, title))
      .filter((id): id is string => Boolean(id));

    if (ids.length !== selected.length) {
      setError("Invalid option. Please try again.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await completeProfileStep5({ lookingFor: ids });
      router.push("/auth/setup/step6");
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
          alt="Relationship goals"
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
              A spectrum of shared <span className="italic font-normal text-[#FBA92A]">passions.</span>
            </h1>
            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-[#F5EFE6]/85 md:mt-3 md:text-base md:hidden">
              Choose the interests that light you up. Mutual hobbies and passions form the sparks of wonderful conversations.
            </p>
            <p className="mt-2 hidden max-w-md text-sm leading-relaxed text-[#F5EFE6]/88 md:mt-4 md:block md:text-base md:leading-relaxed">
              Choose the interests that light you up. Mutual hobbies and passions form the sparks of wonderful conversations.
            </p>
            <div className="mt-4 hidden border-l-2 border-[#FBA92A]/60 pl-5 md:mt-6 md:block">
              <p className="font-amoura-editorial text-sm leading-relaxed text-[#F5EFE6]/85 md:text-base">
                &ldquo;Mutual passions are the sparks, but shared values are the anchor of a lasting connection.&rdquo;
              </p>
              <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.25em] text-[#F5EFE6]/60 md:text-[11px]">
                — Duple Match Philosophy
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
                What are you looking for?
              </h2>
              <p className={authForm.stepSubtitle}>
                Select all relationship intentions that apply to you.
              </p>
            </div>
          </div>

          <div className={authForm.setupBody}>
            <div className="grid grid-cols-2 gap-2 md:gap-2.5 lg:gap-3">
              {OPTIONS.map(({ title, desc, icon }) => {
                const isActive = selected.includes(title);
                return (
                  <button
                    key={title}
                    type="button"
                    onClick={() => toggleSelected(title)}
                    className={`group relative flex flex-col items-start rounded-2xl border p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] md:rounded-[18px] md:p-3 lg:p-3.5 ${
                      isActive
                        ? "border-primary-rose/30 bg-primary-rose/8 ring-2 ring-primary-rose/15"
                        : "border-outline bg-surface hover:border-primary-rose/20 hover:bg-primary-rose/5"
                    }`}
                  >
                    {isActive && (
                      <div className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand-gradient shadow-sm md:right-2.5 md:top-2.5 md:h-6 md:w-6">
                        <Check className="h-3 w-3 text-white md:h-3.5 md:w-3.5" strokeWidth={3} />
                      </div>
                    )}
                    <div
                      className={`mb-1.5 flex h-8 w-8 items-center justify-center rounded-xl transition-colors md:mb-2 md:h-9 md:w-9 md:rounded-2xl lg:h-10 lg:w-10 ${
                        isActive ? "bg-brand-gradient" : "bg-primary-rose/10 group-hover:bg-primary-rose/15"
                      }`}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className={`h-3.5 w-3.5 md:h-4 md:w-4 lg:h-5 lg:w-5 ${isActive ? "text-white" : "text-primary-rose"}`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        {icon}
                      </svg>
                    </div>
                    <p
                      className={`text-[11px] font-bold leading-tight transition-colors sm:text-xs md:text-sm lg:text-[15px] ${
                        isActive ? "text-primary-rose" : "text-text-primary group-hover:text-primary-rose"
                      }`}
                    >
                      {title}
                    </p>
                    <p className="mt-0.5 text-[9px] leading-snug text-text-secondary md:mt-1 md:text-[10px] lg:text-[11px]">
                      {desc}
                    </p>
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
              disabled={selected.length === 0 || isSubmitting}
              className={`${authForm.btnSetupNext} ${selected.length === 0 || isSubmitting ? "pointer-events-none opacity-50" : ""}`}
            >
              {isSubmitting ? "Saving…" : "Next Step"}
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
            <div className="mt-3 text-center">
              <Link
                href="/auth/setup/step4"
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
