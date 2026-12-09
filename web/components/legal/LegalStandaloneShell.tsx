import Link from "next/link";
import type { ReactNode } from "react";
import AppLogo from "@/components/AppLogo";
import { APP_HOME_PATH } from "@/lib/legal/routes";

type LegalStandaloneShellProps = {
  children: ReactNode;
  footer: ReactNode;
};

export default function LegalStandaloneShell({
  children,
  footer,
}: LegalStandaloneShellProps) {
  return (
    <div className="app-scroll fixed inset-0 z-10 overflow-y-auto overflow-x-hidden bg-page-bg text-text-primary">
      <div className="relative min-h-full">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/15" />
          <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-secondary-coral/15 blur-3xl dark:bg-secondary-coral/10" />
        </div>

        <div className="relative mx-auto max-w-4xl px-4 py-6 md:px-8 md:py-10">
          <header className="mb-8 border-b border-outline/60 pb-6">
            <Link href={APP_HOME_PATH} className="inline-flex w-fit transition-opacity hover:opacity-85">
              <AppLogo variant="lockup" baseSize={34} priority />
            </Link>
          </header>

          {children}

          <footer className="mt-10 border-t border-outline/60 pt-8 text-center">
            {footer}
            <p className="mt-6 text-[11px] font-medium text-text-secondary/80">
              Copyright &copy; 2025 Duple Match — All Rights Reserved.
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
}
