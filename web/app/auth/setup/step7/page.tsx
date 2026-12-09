"use client";

import { useState } from "react";
import { authForm } from "@/lib/auth-form-styles";
import Image from "next/image";
import Link from "next/link";
import { MapPin } from "lucide-react";
import { useRouter } from "next/navigation";
import AppLogo from "@/components/AppLogo";
import { completeProfileStep7 } from "@/lib/api/profile";
import { ApiError } from "@/lib/api/client";
import { clearAuthSession } from "@/lib/auth-session";
import { getSetupProgressForRoute } from "@/lib/setup-steps";
import { clearSetupDraft } from "@/lib/hooks/use-setup-draft";

const STEP_PROGRESS = getSetupProgressForRoute(7);

export default function LocationScreen() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async () => {
    setIsSubmitting(true);
    setError("");

    const saveLocation = async (longitude: number, latitude: number) => {
      await completeProfileStep7({ longitude, latitude });
      clearSetupDraft(); // ← wipe draft after final step succeeds
      router.push("/discover");
    };

    if (!navigator.geolocation) {
      setError("Geolocation is not supported in this browser.");
      setIsSubmitting(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          await saveLocation(pos.coords.longitude, pos.coords.latitude);
        } catch (e) {
          setError(e instanceof ApiError ? e.message : "Failed to save location.");
          setIsSubmitting(false);
        }
      },
      () => {
        setError("Location permission denied. Enable location to continue.");
        setIsSubmitting(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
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
          alt="Location"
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
              Connecting you with <span className="italic font-normal text-[#FBA92A]">real people</span>,
              right where you are.
            </h1>
            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-[#F5EFE6]/85 md:mt-3 md:text-base">
              Experience authentic connections with people who share your values
              and lifestyle in your local area.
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
                  <span className={authForm.progressLabel}>
                    Final Step ✦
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
                <div className="h-full w-full rounded-full bg-brand-gradient transition-all duration-1000 ease-out" />
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className={authForm.stepTitle}>
                Location Access
              </h2>
              <p className={authForm.stepSubtitle}>
                Help us find matches near you.
              </p>
            </div>
          </div>

          <div className={authForm.setupBody}>
            <div className="relative mx-auto my-4 flex h-48 w-full max-w-[280px] items-center justify-center overflow-hidden rounded-full border border-primary-rose/15 bg-primary-rose/4 shadow-[inset_0_2px_12px_rgba(194,89,63,0.06)] md:h-56 md:max-w-[320px]">
              {/* Radar Sweep Effect */}
              <div className="absolute inset-0 origin-center animate-[spin_8s_linear_infinite] bg-linear-to-tr from-primary-rose/15 via-transparent to-transparent pointer-events-none rounded-full" />

              {/* Radar Concentric Rings */}
              <div className="absolute h-16 w-16 rounded-full border border-primary-rose/10 md:h-20 md:w-20" />
              <div className="absolute h-32 w-32 rounded-full border border-dashed border-primary-rose/15 md:h-36 md:w-36" />
              <div className="absolute h-44 w-44 rounded-full border border-primary-rose/5 md:h-52 md:w-52" />
              
              {/* Pulsing Scanner Rings */}
              <div className="absolute h-16 w-16 animate-ping rounded-full bg-primary-rose/5 duration-1000" />
              <div className="absolute h-28 w-28 animate-[pulse_2s_infinite] rounded-full bg-primary-rose/5" />
              
              {/* Floating Match Avatars */}
              {/* Sarah */}
              <div className="absolute left-4 top-6 h-11 w-11 animate-[bounce_4.5s_infinite_ease-in-out] rounded-full border-2 border-white/90 bg-white shadow-md transition-transform hover:scale-105 md:left-6 md:top-8">
                <img
                  src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=120&h=120&q=80"
                  alt="Sarah"
                  className="h-full w-full rounded-full object-cover"
                />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border border-white animate-pulse" />
              </div>
              
              {/* Mark */}
              <div className="absolute right-6 top-8 h-10 w-10 animate-[bounce_3.5s_infinite_ease-in-out_0.5s] rounded-full border-2 border-white/90 bg-white shadow-md transition-transform hover:scale-105 md:right-8 md:top-10">
                <img
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=120&h=120&q=80"
                  alt="Mark"
                  className="h-full w-full rounded-full object-cover"
                />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border border-white animate-pulse" />
              </div>
              
              {/* Jessica */}
              <div className="absolute right-8 bottom-6 h-11 w-11 animate-[bounce_5.5s_infinite_ease-in-out_1s] rounded-full border-2 border-white/90 bg-white shadow-md transition-transform hover:scale-105 md:right-10 md:bottom-8">
                <img
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=120&h=120&q=80"
                  alt="Jessica"
                  className="h-full w-full rounded-full object-cover"
                />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border border-white animate-pulse" />
              </div>
              
              {/* Alex */}
              <div className="absolute left-6 bottom-10 h-10 w-10 animate-[bounce_5s_infinite_ease-in-out_1.5s] rounded-full border-2 border-white/90 bg-white shadow-md transition-transform hover:scale-105 md:left-8 md:bottom-12">
                <img
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=120&h=120&q=80"
                  alt="Alex"
                  className="h-full w-full rounded-full object-cover"
                />
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border border-white animate-pulse" />
              </div>

              {/* Central Map Pin */}
              <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full bg-brand-gradient shadow-[0_8px_24px_rgba(194,89,63,0.38)] md:h-16 md:w-16">
                <MapPin className="h-6 w-6 text-[#FFFDF9] md:h-7 md:w-7" />
              </div>
            </div>

            <div className="mb-3 text-center md:mb-4">
              <h3 className="font-display text-lg font-semibold tracking-tight text-text-primary md:text-xl">
                Location Access Required
              </h3>
              <p className="mt-1.5 text-[11px] leading-snug text-text-secondary md:text-xs lg:text-sm">
                Duple Match uses your location to help you discover nearby matches
                and improve your local connection experience.
              </p>
            </div>

            <div className={authForm.infoBox}>
              <div className="flex items-center gap-3">
                <div className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-primary-rose/10 md:h-6 md:w-6">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 text-primary-rose md:h-3.5 md:w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m-1-8a9 9 0 11-3.22 16.128M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707" />
                  </svg>
                </div>
                <div className="text-left">
                  <p className={authForm.infoBoxTitle}>
                    Privacy First
                  </p>
                  <p className={authForm.infoBoxText}>
                    We never sell your location data. You can disable location
                    access anytime from your device settings.
                  </p>
                </div>
              </div>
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
              onClick={handleContinue}
              disabled={isSubmitting}
              className={authForm.btnSetupNext}
            >
              {isSubmitting ? "Saving…" : "I agree — continue"}
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
            <div className="mt-3 text-center">
              <Link
                href="/auth/setup/step6"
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
