"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  CredentialResponse,
  GoogleLogin,
  useGoogleOAuth,
} from "@react-oauth/google";
import { isGoogleWebSignInConfigured } from "@/lib/env/public";

type Props = {
  label: string;
  disabled?: boolean;
  className?: string;
  onSuccess: (response: CredentialResponse) => void;
  onError: (message: string) => void;
};

function GoogleButtonVisual({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <div
      className={`${className} pointer-events-none flex items-center justify-center gap-3`}
      aria-hidden
    >
      <svg
        className="shrink-0 max-[374px]:h-[18px] max-[374px]:w-[18px] min-[375px]:h-5 min-[375px]:w-5 min-[431px]:h-[22px] min-[431px]:w-[22px] md:h-6 md:w-6"
        viewBox="0 0 24 24"
      >
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      <span>{label}</span>
    </div>
  );
}

/** Real Google button (invisible, on top) + styled label underneath. */
const defaultGoogleClass =
  "flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-outline bg-surface px-5 text-sm font-semibold text-text-primary shadow-sm transition hover:bg-surface-dim md:h-[52px] md:text-base";

function GoogleSignInOverlay({
  label,
  className = defaultGoogleClass,
  disabled,
  onSuccess,
  onError,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const { scriptLoadedSuccessfully } = useGoogleOAuth();

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const update = () => setWidth(Math.max(el.offsetWidth, 280));
    update();

    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const ready = scriptLoadedSuccessfully && width > 0;
  const waitingLabel = !scriptLoadedSuccessfully
    ? "Loading Google…"
    : label;

  useEffect(() => {
    if (scriptLoadedSuccessfully) return;
    const timer = window.setTimeout(() => {
      onError(
        "Google Sign-In did not load. Disable ad blockers, allow accounts.google.com, then refresh.",
      );
    }, 12_000);
    return () => window.clearTimeout(timer);
  }, [scriptLoadedSuccessfully, onError]);

  return (
    <div
      ref={wrapRef}
      className={`relative w-full ${disabled ? "pointer-events-none opacity-60" : ""}`}
    >
      <GoogleButtonVisual
        label={waitingLabel}
        className={className}
      />

      {ready ? (
        <div
          className="absolute inset-0 z-10 overflow-hidden opacity-0"
          title={label}
        >
          <GoogleLogin
            onSuccess={onSuccess}
            onError={() =>
              onError("Google Sign In was cancelled or failed.")
            }
            useOneTap={false}
            type="standard"
            size="large"
            text="signin_with"
            shape="rectangular"
            width={width}
            containerProps={{
              className: "h-full w-full",
              style: { height: "100%", width: "100%" },
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

export default function GoogleSignInButton(props: Props) {
  const { className = defaultGoogleClass, onError } = props;

  if (!isGoogleWebSignInConfigured()) {
    return (
      <button
        type="button"
        className={className}
        onClick={() =>
          onError(
            "Set NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID in .env.local, then restart the dev server.",
          )
        }
      >
        <GoogleButtonVisual label={props.label} className={className} />
      </button>
    );
  }

  return <GoogleSignInOverlay {...props} className={className} />;
}
