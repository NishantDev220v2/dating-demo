import Link from "next/link";
import AppLogo from "@/components/AppLogo";
import LegalPageLink from "@/components/legal/LegalPageLink";
import { LEGAL_HELP_PATH, LEGAL_PRIVACY_PATH } from "@/lib/legal/routes";

export default function LegalGatePage() {
  return (
    <main className="min-h-dvh bg-page-bg">
      <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-5 py-8 sm:px-8">
        <div className="mb-6 flex items-center gap-3">
          <AppLogo className="h-11 w-11 object-contain" />
          <div>
            <p className="font-display text-xl font-semibold text-text-primary">Duple Match</p>
            <p className="text-xs uppercase tracking-[0.14em] text-text-secondary">Legal consent</p>
          </div>
        </div>

        <section className="rounded-3xl border border-border bg-surface p-6 shadow-[0_16px_44px_-16px_rgba(34,24,20,0.12)] sm:p-7">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-text-primary sm:text-4xl">
            Legal information
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-text-secondary sm:text-base">
            Please review our terms and privacy documents before continuing.
          </p>

          <div className="mt-6 grid gap-3">
            <LegalPageLink
              href={LEGAL_HELP_PATH}
              className="rounded-full border border-border px-4 py-3 text-center text-sm font-semibold text-text-primary transition-colors hover:bg-surface-alt"
            >
              Terms of Service
            </LegalPageLink>
            <LegalPageLink
              href={LEGAL_PRIVACY_PATH}
              className="rounded-full border border-border px-4 py-3 text-center text-sm font-semibold text-text-primary transition-colors hover:bg-surface-alt"
            >
              Privacy Policy
            </LegalPageLink>
            <Link
              href="/auth"
              className="rounded-full bg-brand-gradient px-4 py-3 text-center text-sm font-bold text-[#FFFDF9] shadow-[0_10px_24px_-6px_rgba(194,89,63,0.4)] transition hover:opacity-95"
            >
              Agree and continue
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
