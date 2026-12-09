import Link from "next/link";
import { Mail } from "lucide-react";
import LegalStandaloneShell from "@/components/legal/LegalStandaloneShell";
import PrivacyDocument from "@/components/legal/PrivacyDocument";
import { LEGAL_HELP_PATH } from "@/lib/legal/routes";
import { PRIVACY_EMAIL } from "@/lib/legal/privacy-sections";

export default function PrivacyPage() {
  return (
    <LegalStandaloneShell
      footer={
        <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-text-secondary md:text-sm">
          <Link
            href={LEGAL_HELP_PATH}
            className="rounded-full border border-outline bg-surface px-4 py-2 transition-colors hover:border-primary-rose/30 hover:text-primary-rose"
          >
            Terms &amp; Conditions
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
            Privacy Policy
          </h1>
          <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-text-secondary">
            Last updated: 4 July 2025
          </p>
          <p className="mt-4 text-sm leading-relaxed text-text-secondary md:text-[15px]">
            How Duple Match collects, uses, and protects your personal data across
            our mobile apps and website.
          </p>
          <p className="mt-4 text-sm leading-relaxed text-text-secondary md:text-[15px]">
            Contact:{" "}
            <a
              href={`mailto:${PRIVACY_EMAIL}`}
              className="inline-flex items-center gap-1 font-bold text-primary-rose hover:underline"
            >
              {PRIVACY_EMAIL}
              <Mail className="h-3.5 w-3.5" aria-hidden />
            </a>
          </p>
        </div>

        <div className="rounded-[32px] border border-outline bg-surface px-5 py-2 shadow-sm md:px-10 md:py-4">
          <PrivacyDocument />
        </div>
      </main>
    </LegalStandaloneShell>
  );
}
