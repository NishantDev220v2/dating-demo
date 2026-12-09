"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * Apple redirects here after Sign in with Apple (non-popup / fallback).
 * Popup flow usually completes on /auth without visiting this page.
 */
export default function AppleAuthCallbackPage() {
  const [status, setStatus] = useState<"working" | "done" | "error">("working");

  useEffect(() => {
    const hasOpener = typeof window !== "undefined" && Boolean(window.opener);
    if (hasOpener) {
      try {
        window.close();
      } catch {
        /* ignore */
      }
      setStatus("done");
      return;
    }
    setStatus("error");
  }, []);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 text-center">
      {status === "working" && (
        <p className="text-text-secondary">Finishing Apple Sign In…</p>
      )}
      {status === "done" && (
        <p className="text-text-secondary">You can close this tab.</p>
      )}
      {status === "error" && (
        <>
          <p className="text-text-secondary">
            Apple Sign In could not complete here. Return to the app and try
            again.
          </p>
          <Link
            href="/auth"
            className="mt-4 font-semibold text-primary-rose hover:underline"
          >
            Back to sign in
          </Link>
        </>
      )}
    </div>
  );
}
