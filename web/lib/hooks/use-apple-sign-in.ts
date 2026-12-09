"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { APPLE_CLIENT_ID, APPLE_REDIRECT_URI } from "@/lib/env/public";

const APPLE_SCRIPT =
  "https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js";

let appleScriptPromise: Promise<void> | null = null;

function loadAppleScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Apple Sign In is only available in the browser."));
  }
  if (window.AppleID?.auth) return Promise.resolve();
  if (appleScriptPromise) return appleScriptPromise;

  appleScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${APPLE_SCRIPT}"]`,
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error("Failed to load Apple Sign In.")),
        { once: true },
      );
      if (window.AppleID?.auth) resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = APPLE_SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Apple Sign In."));
    document.head.appendChild(script);
  });

  return appleScriptPromise;
}

export function getAppleRedirectUri(): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/auth/apple/callback`;
  }
  if (APPLE_REDIRECT_URI) return APPLE_REDIRECT_URI;
  return "http://localhost:3000/auth/apple/callback";
}

export function useAppleSignIn() {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const clientId = APPLE_CLIENT_ID;
  const initialized = useRef(false);

  useEffect(() => {
    if (!clientId) {
      setInitError("Apple Sign In is not configured for web.");
      return;
    }

    let cancelled = false;

    void loadAppleScript()
      .then(() => {
        if (cancelled || initialized.current || !window.AppleID?.auth) return;
        window.AppleID.auth.init({
          clientId,
          scope: "name email",
          redirectURI: getAppleRedirectUri(),
          usePopup: true,
        });
        initialized.current = true;
        setReady(true);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setInitError(
            err instanceof Error ? err.message : "Apple Sign In failed to initialize.",
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const signIn = useCallback(async (): Promise<AppleSignInSuccessDetail> => {
    if (!clientId) {
      throw new Error(
        "Set NEXT_PUBLIC_APPLE_CLIENT_ID in .env.local (Apple Services ID for web).",
      );
    }
    await loadAppleScript();
    if (!window.AppleID?.auth) {
      throw new Error("Apple Sign In is not available.");
    }
    if (!initialized.current) {
      window.AppleID.auth.init({
        clientId,
        scope: "name email",
        redirectURI: getAppleRedirectUri(),
        usePopup: true,
      });
      initialized.current = true;
    }
    return window.AppleID.auth.signIn();
  }, [clientId]);

  return {
    signIn,
    ready: ready && Boolean(clientId),
    configured: Boolean(clientId),
    initError,
  };
}
