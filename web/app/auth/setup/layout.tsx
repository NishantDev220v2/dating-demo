"use client";

import AuthGate from "@/components/auth/AuthGate";
import { useSetupGuard } from "@/lib/hooks/use-setup-guard";

export default function SetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useSetupGuard();

  return <AuthGate state={state}>{children}</AuthGate>;
}
