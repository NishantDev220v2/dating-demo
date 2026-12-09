"use client";

import type { AuthGuardState } from "@/lib/hooks/use-auth-guard";

type AuthGateProps = {
  state: AuthGuardState;
  children: React.ReactNode;
};

export default function AuthGate({ state, children }: AuthGateProps) {
  if (state !== "allowed") {
    return (
      <div
        className="flex min-h-dvh flex-1 items-center justify-center bg-page-bg"
        aria-busy="true"
        aria-live="polite"
      >
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary-rose/30 border-t-primary-rose" />
      </div>
    );
  }

  return <>{children}</>;
}
