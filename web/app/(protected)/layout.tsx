"use client";

import { useEffect } from "react";
import AuthGate from "@/components/auth/AuthGate";
import PresencePublisher from "@/components/PresencePublisher";
import E2eePublisher from "@/components/E2eePublisher";
import LocationPublisher from "@/components/LocationPublisher";
import { UnreadMessagesProvider } from "@/lib/hooks/use-unread-messages";
import { useAuthGuard } from "@/lib/hooks/use-auth-guard";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const state = useAuthGuard();

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    html.classList.add("app-viewport-locked");
    body.classList.add("app-viewport-locked");

    return () => {
      html.classList.remove("app-viewport-locked");
      body.classList.remove("app-viewport-locked");
    };
  }, []);

  return (
    <AuthGate state={state}>
      <UnreadMessagesProvider>
        <PresencePublisher />
        <E2eePublisher />
        <LocationPublisher />
        {children}
      </UnreadMessagesProvider>
    </AuthGate>
  );
}
