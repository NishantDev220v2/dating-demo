import Link from "next/link";
import LegalStandaloneShell from "@/components/legal/LegalStandaloneShell";
import TermsDocument from "@/components/legal/TermsDocument";
import { LEGAL_PRIVACY_PATH } from "@/lib/legal/routes";

export default function HelpSupportPage() {
  return (
    <LegalStandaloneShell
      footer={
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-text-secondary md:text-sm">
          <Link
            href={LEGAL_PRIVACY_PATH}
            className="rounded-full border border-outline bg-surface px-4 py-2 transition-colors hover:border-primary-rose/30 hover:text-primary-rose"
          >
            Privacy Policy
          </Link>
          <Link
            href="/auth"
            className="rounded-full bg-brand-gradient px-4 py-2 font-semibold text-[#FFFDF9] shadow-md shadow-primary-rose/20 transition-opacity hover:brightness-[1.03]"
          >
            Sign up for free
          </Link>
        </div>
      }
    >
      <main>
        <div className="mb-8 rounded-[32px] border border-outline bg-surface/90 p-6 shadow-sm backdrop-blur-sm md:p-10">
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-primary-rose">
            Legal
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-text-primary md:text-4xl">
            Duple Match — Terms &amp; Conditions (2025)
          </h1>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-text-secondary">
            Last Updated: 2025
          </p>
        </div>

        <div className="rounded-[32px] border border-outline bg-surface px-5 py-2 shadow-sm md:px-10 md:py-4">
          <TermsDocument numberedSections />
        </div>
      </main>
    </LegalStandaloneShell>
  );
}
