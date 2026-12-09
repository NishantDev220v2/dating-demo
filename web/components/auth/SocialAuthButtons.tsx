"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { CredentialResponse } from "@react-oauth/google";
import GoogleSignInButton from "@/components/auth/GoogleSignInButton";
import { loginWithApple, loginWithGoogle } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { resolvePostLoginPath } from "@/lib/auth-routes";
import { saveAuthSession } from "@/lib/auth-session";
import { useAppleSignIn } from "@/lib/hooks/use-apple-sign-in";
import { parseJwtPayload } from "@/lib/oauth/parse-jwt";
import { toastApiError, toastError } from "@/lib/toast";

export type SocialAuthVariant = "signin" | "signup";

type GoogleJwtClaims = {
  email?: string;
  name?: string;
  picture?: string;
};

type AppleJwtClaims = {
  email?: string;
};

type Props = {
  variant: SocialAuthVariant;
  /** Apple button uses brand gradient (auth page style). */
  applePrimary?: boolean;
  appleButtonClassName?: string;
  googleButtonClassName?: string;
  appleButtonStyle?: React.CSSProperties;
};

function appleDisplayName(detail: AppleSignInSuccessDetail): string {
  const parts = detail.user?.name;
  if (parts?.firstName || parts?.lastName) {
    return [parts.firstName, parts.lastName].filter(Boolean).join(" ").trim();
  }
  return "Apple User";
}

function resolveAppleEmail(detail: AppleSignInSuccessDetail): string {
  const fromUser = detail.user?.email?.trim();
  if (fromUser) return fromUser;
  const claims = parseJwtPayload<AppleJwtClaims>(detail.authorization.id_token);
  const fromToken = claims?.email?.trim();
  if (fromToken) return fromToken;
  throw new Error(
    "Apple did not share an email. Use a private relay address or sign in with email instead.",
  );
}

function SocialAuthButtonsInner({
  variant,
  applePrimary = true,
  appleButtonClassName,
  googleButtonClassName,
  appleButtonStyle,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSignin = variant === "signin";
  const { signIn: appleSignIn, ready: appleReady, configured: appleConfigured } =
    useAppleSignIn();

  const [loading, setLoading] = useState<"google" | "apple" | null>(null);

  const appleLabel = isSignin ? "Sign in with Apple" : "Sign up with Apple";
  const googleLabel = isSignin ? "Sign in with Google" : "Sign up with Google";

  const defaultAppleClass = applePrimary
    ? "flex h-12 w-full items-center justify-center gap-3 rounded-2xl bg-brand-gradient px-5 text-sm font-semibold text-[#FFFDF9] shadow-[0_10px_24px_-6px_rgba(194,89,63,0.4)] transition hover:opacity-95 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 md:h-[52px] md:text-base"
    : "flex w-full items-center justify-center gap-2.5 rounded-2xl px-4 py-3.5 text-[15px] font-semibold text-[#FFFDF9] shadow-md transition hover:opacity-[0.97] disabled:cursor-not-allowed disabled:opacity-60 sm:py-4";

  const defaultGoogleClass =
    "flex h-12 w-full items-center justify-center gap-3 rounded-2xl border border-outline bg-surface px-5 text-sm font-semibold text-text-primary shadow-sm transition hover:bg-surface-dim disabled:cursor-not-allowed disabled:opacity-60 md:h-[52px] md:text-base";

  const busy = loading !== null;

  async function finishSocialLogin(
    provider: "google" | "apple",
    run: () => Promise<{ accessToken: string; user: Parameters<typeof saveAuthSession>[1] }>,
  ) {
    setLoading(provider);
    try {
      const result = await run();
      await saveAuthSession(result.accessToken, result.user);
      router.push(
        resolvePostLoginPath(result.user, searchParams.get("redirect")),
      );
    } catch (e) {
      if (e instanceof ApiError) {
        toastError(e.message);
      } else if (e instanceof Error) {
        toastError(e.message);
      } else {
        toastError("Sign in failed. Please try again.");
      }
    } finally {
      setLoading(null);
    }
  }

  const handleGoogleSuccess = async (response: CredentialResponse) => {
    const idToken = response.credential;
    if (!idToken) {
      toastError("Google did not return a sign-in token.");
      return;
    }

    const claims = parseJwtPayload<GoogleJwtClaims>(idToken);
    const email = claims?.email?.trim();
    if (!email) {
      toastError("Google account email is required.");
      return;
    }

    await finishSocialLogin("google", () =>
      loginWithGoogle({
        idToken,
        user: {
          email,
          name: claims?.name?.trim() || "Google User",
          photo: claims?.picture ?? "",
        },
      }),
    );
  };

  const handleApple = async () => {
    if (!appleConfigured) {
      toastError(
        "Set NEXT_PUBLIC_APPLE_CLIENT_ID in .env.local (Apple Services ID for web).",
      );
      return;
    }
    if (!appleReady) {
      toastError("Apple Sign In is still loading. Try again in a moment.");
      return;
    }

    try {
      const detail = await appleSignIn();
      const email = resolveAppleEmail(detail);
      const identityToken = detail.authorization.id_token;

      await finishSocialLogin("apple", () =>
        loginWithApple({
          identityToken,
          user: {
            email,
            name: appleDisplayName(detail),
            photo: "",
          },
        }),
      );
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Apple Sign In was cancelled or failed.";
      if (!/cancel|popup closed|user closed/i.test(msg)) {
        toastError(msg);
      }
    }
  };

  return (
    <>
      {/* Sign in or up with Apple button */}
      {/* <button
        type="button"
        disabled={busy}
        onClick={() => void handleApple()}
        className={appleButtonClassName ?? defaultAppleClass}
        style={
          appleButtonStyle ??
          (!appleButtonClassName && !applePrimary
            ? { backgroundImage: "var(--brand-gradient)" }
            : undefined)
        }
      >
        <svg
          className="h-[18px] w-[18px] shrink-0 fill-current md:h-5 md:w-5"
          viewBox="0 0 384 512"
          aria-hidden
        >
          <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" />
        </svg>
        {loading === "apple" ? "Continuing…" : appleLabel}
      </button>*/}

      <GoogleSignInButton
        label={loading === "google" ? "Continuing…" : googleLabel}
        disabled={busy}
        className={googleButtonClassName ?? defaultGoogleClass}
        onSuccess={(res) => void handleGoogleSuccess(res)}
        onError={(message) => toastError(message)}
      />
    </>
  );
}

export default function SocialAuthButtons(props: Props) {
  return (
    <Suspense
      fallback={
        <div
          className="h-12 w-full animate-pulse rounded-2xl bg-surface-dim md:h-[52px]"
          aria-hidden
        />
      }
    >
      <SocialAuthButtonsInner {...props} />
    </Suspense>
  );
}
