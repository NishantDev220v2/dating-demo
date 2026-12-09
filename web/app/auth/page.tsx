"use client";

import { Suspense, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import LegalPageLink from "@/components/legal/LegalPageLink";
import AppLogo from "@/components/AppLogo";
import SocialAuthButtons from "@/components/auth/SocialAuthButtons";
import { LEGAL_HELP_PATH, LEGAL_PRIVACY_PATH } from "@/lib/legal/routes";
import { authEntry, authSplit } from "@/lib/auth-form-styles";
import { persistAuthMethod } from "@/lib/auth-flow-navigation";
import { useAuthEntryRedirect } from "@/lib/hooks/use-auth-entry-redirect";
import { clearAuthSession } from "@/lib/auth-session";
import { clearSetupDraft } from "@/lib/hooks/use-setup-draft";

function AuthScreenContent() {
  const { checking, resumeSetupPath } = useAuthEntryRedirect();
  const [clearing, setClearing] = useState(false);

  const handleStartFresh = async () => {
    setClearing(true);
    try {
      clearSetupDraft();
      await clearAuthSession();
      window.location.reload();
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className={authSplit.root}>
      <section className={authSplit.hero}>
        <Image
          src="/images/amoura-auth-hero.jpg"
          alt="Couple strolling through a sunlit colonnade"
          fill
          priority
          className="object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#14100E]/85 via-[#14100E]/30 to-[#14100E]/30 md:from-[#14100E]/82 md:via-[#14100E]/25 md:to-[#14100E]/35"
          aria-hidden
        />

        <div className="relative z-10 flex h-full min-h-0 flex-col justify-between p-5 text-[#FBF8F3] md:p-8 lg:p-10 xl:p-12">
          <div className="flex items-center">
            <AppLogo variant="lockup" tone="light" />
          </div>

          <div className="mt-4 max-w-xl pb-1 md:mt-0 md:pb-2">
            <div className="mb-2 inline-flex rounded-full border border-[#FBF8F3]/25 bg-[#181310]/45 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-[#F5EFE6] backdrop-blur-md md:mb-4 md:px-4 md:py-1.5 md:text-[11px]">
              Start matching
            </div>
            <h1 className="font-display text-3xl font-semibold leading-[1.06] tracking-tight sm:text-4xl md:text-[clamp(2.25rem,4vw,3.5rem)] lg:text-[clamp(2.5rem,3.8vw,4rem)]">
              Connections built
              <br />
              for a <span className="italic font-normal text-[#FBA92A]">lifetime.</span>
            </h1>
          </div>
        </div>
      </section>

      <section
        className={`${authSplit.formPanel} text-text-primary selection:bg-primary-rose/20 selection:text-primary-rose`}
      >
        <div className={authSplit.entryPanelInner}>
          <div className={authEntry.content}>
            {checking ? (
              <p className="py-16 text-center text-sm text-text-secondary">
                Loading…
              </p>
            ) : (
              <>
                <header className={authEntry.sectionHeader}>
                  <h2 className={authEntry.title}>Get started</h2>
                </header>

                {resumeSetupPath && (
                  <div className="mb-4 rounded-2xl border border-primary-rose/30 bg-primary-rose/10 p-4 text-center">
                    <p className="text-xs font-bold text-text-primary">
                      Profile setup is in progress
                    </p>
                    <p className="mt-1 text-[11px] text-text-secondary">
                      You can continue where you left off, or start over with another account.
                    </p>
                    <div className="mt-3 flex items-center justify-center gap-2">
                      <Link
                        href={resumeSetupPath}
                        className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-2 text-xs font-bold text-[#FFFDF9] shadow-sm hover:opacity-95 active:scale-[0.98] transition-all"
                      >
                        Resume Setup
                      </Link>
                      <button
                        type="button"
                        onClick={handleStartFresh}
                        disabled={clearing}
                        className="rounded-full border border-outline bg-surface px-3 py-2 text-xs font-semibold text-text-secondary hover:text-[#9A3412] hover:border-[#9A3412]/40 active:scale-[0.98] transition-all disabled:opacity-50"
                      >
                        {clearing ? "Clearing…" : "Start Fresh / Sign Out"}
                      </button>
                    </div>
                  </div>
                )}

                <div className={authEntry.methodStack}>
                  <Link
                    href="/auth/email"
                    className={authEntry.methodBtn}
                    onClick={() => persistAuthMethod("email")}
                  >
                    <Mail
                      className={authEntry.methodIcon}
                      strokeWidth={2.25}
                    />
                    Continue with Email
                  </Link>

                  <Link
                    href="/auth/phone"
                    className={authEntry.methodBtn}
                    onClick={() => persistAuthMethod("phone")}
                  >
                    <Phone
                      className={authEntry.methodIcon}
                      strokeWidth={2.25}
                    />
                    Continue with Phone
                  </Link>

                  <SocialAuthButtons
                    variant="signin"
                    googleButtonClassName={authEntry.methodBtn}
                  />
                </div>

                <div className={authEntry.sectionFooter}>
                  <div className="text-center">
                    <Link href="/" className={authEntry.backLink}>
                      Back to home
                    </Link>
                  </div>

                  <p className={authEntry.legal}>
                    By continuing, you agree to our{" "}
                    <LegalPageLink
                      href={LEGAL_HELP_PATH}
                      className="font-semibold text-primary-rose hover:underline"
                    >
                      Terms
                    </LegalPageLink>
                    . Learn how we process your data in our{" "}
                    <LegalPageLink
                      href={LEGAL_PRIVACY_PATH}
                      className="font-semibold text-primary-rose hover:underline"
                    >
                      Privacy Policy
                    </LegalPageLink>{" "}
                    and Cookies Policy.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default function AuthScreen() {
  return (
    <Suspense
      fallback={
        <div
          className="flex h-[100dvh] max-h-[100dvh] w-full items-center justify-center overflow-hidden bg-background"
          aria-busy
          aria-label="Loading"
        />
      }
    >
      <AuthScreenContent />
    </Suspense>
  );
}
