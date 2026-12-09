"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Value } from "react-phone-number-input";
import { requestOtp } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import {
  buildVerifyPath,
  persistAuthMethod,
} from "@/lib/auth-flow-navigation";
import AppLogo from "@/components/AppLogo";
import PhoneNumberField, {
  validatePhoneValue,
} from "@/components/auth/PhoneNumberField";
import { 
  Mail, 
  ShieldCheck, 
  ArrowLeft,
  AlertCircle 
} from "lucide-react";

const LOGIN_FLOW_SRC = "/images/amoura-auth-hero.jpg";

const C = {
  pink: "var(--primary-rose)",
  pinkDeep: "#E11D48",
  navy: "var(--text-primary)",
  muted: "var(--text-secondary)",
} as const;

type Props = {
  mode?: "signup" | "signin";
  method?: "email" | "phone" | "apple" | "google";
};

export default function AuthEmailStepScreen({ mode = "signup", method = "email" }: Props) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const isPhoneMethod = method === "phone";
  const authMethod = isPhoneMethod ? "phone" : "email";

  useEffect(() => {
    if (method === "phone" || method === "email") {
      persistAuthMethod(method);
    }
  }, [method]);
  const promptTitle = isPhoneMethod ? "What's your phone number?" : "What's your email?";
  const verifyLine = isPhoneMethod ? "Verify your phone." : "Verify your email.";
  const inputType = isPhoneMethod ? "tel" : "email";
  const inputPlaceholder = isPhoneMethod
    ? "Enter your phone number"
    : "Enter your email address";
  const privacyText = isPhoneMethod
    ? "We'll never share your phone number with anyone."
    : "We'll never share your email with anyone.";

  const [value, setValue] = useState(isPhoneMethod ? "" : "");
  const [phoneValue, setPhoneValue] = useState<Value>();
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    if (isPhoneMethod) {
      return validatePhoneValue(phoneValue);
    }
    if (!value.trim()) return "Email address is required";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      return "Please enter a valid email address";
    }
    return "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validate();
    if (err) {
      setError(err);
      return;
    }

    if (isPhoneMethod && !phoneValue) {
      setError("Phone number is required");
      return;
    }

    const trimmed = isPhoneMethod ? phoneValue! : value.trim();
    const authMethod = isPhoneMethod ? "phone" : "email";
    setIsSubmitting(true);
    setError("");
    try {
      await requestOtp(mode, authMethod, trimmed);
      router.push(buildVerifyPath(authMethod, trimmed));
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Failed to send verification code.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-page-bg text-text-primary lg:flex-row">
      <div className="relative hidden min-h-[150px] w-full shrink-0 overflow-hidden sm:min-h-[220px] lg:block lg:min-h-0 lg:w-1/2">
        <Image
          src={LOGIN_FLOW_SRC}
          alt=""
          fill
          className="object-cover object-center"
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14100E]/82 via-[#14100E]/35 to-[#14100E]/15 lg:from-[#14100E]/75 lg:via-[#14100E]/30 lg:to-transparent"
          aria-hidden
        />
        <div className="pointer-events-none absolute inset-0 hidden flex-col justify-end p-6 pb-8 sm:flex sm:p-8 sm:pb-10 lg:p-10 lg:pb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#F5EFE6]/75">
            Duple Match
          </p>
          <h2 className="font-display mt-2 max-w-md text-2xl font-semibold leading-tight tracking-tight text-[#FBF8F3] sm:text-3xl lg:text-[2.45rem] lg:leading-[1.12]">
            {isSignup ? (
              <>
                Real people. <span className="italic font-normal text-[#FBA92A]">Real chemistry.</span>
              </>
            ) : (
              <>
                Pick up where <span className="italic font-normal text-[#FBA92A]">love left off.</span>
              </>
            )}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#F5EFE6]/85 sm:text-[15px]">
            {isSignup
              ? "Join a community built for meaningful matches—not endless scrolling."
              : "Your next conversation, date, or spark is one sign-in away."}
          </p>
        </div>
      </div>

      <div className="relative flex w-full flex-1 flex-col bg-page-bg lg:w-1/2">
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col px-4 pb-7 pt-6 sm:max-w-[440px] sm:px-8 sm:pb-10 sm:pt-8 lg:max-w-[620px] lg:px-10 lg:pb-10 lg:pt-10">
          <header className="flex shrink-0 items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
              <AppLogo className="h-11 w-11 shrink-0 object-contain sm:h-12 sm:w-12" />
              <div className="min-w-0 text-left">
                <p className="font-display truncate text-xl font-semibold tracking-tight text-text-primary sm:text-2xl">
                  Duple Match
                </p>
              </div>
            </div>
          </header>

          <form
            onSubmit={handleSubmit}
            className="mt-5 rounded-3xl border border-border bg-surface px-5 py-7 shadow-[0_20px_50px_-18px_rgba(34,24,20,0.16)] sm:mt-8 sm:px-8 sm:py-8"
          >
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary-rose/10">
              {isPhoneMethod ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-primary-rose" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
              ) : (
                <Mail className="h-10 w-10 text-primary-rose" />
              )}
            </div>

            <h1 className="font-display text-center text-[1.9rem] font-semibold tracking-tight text-text-primary sm:text-[2.2rem]">
              {promptTitle}
            </h1>
            <p className="mt-2 text-center text-base leading-relaxed text-text-secondary sm:text-[15px]">
              Don&apos;t lose access to your account.
              <br />
              {verifyLine}
            </p>

            {isPhoneMethod ? (
              <div className="mt-6">
                <PhoneNumberField
                  value={phoneValue}
                  onChange={(next) => {
                    setPhoneValue(next);
                    if (error) setError("");
                  }}
                  error={!!error}
                  success={!validate() && !!phoneValue}
                />
              </div>
            ) : (
              <label className={`mt-6 flex items-center gap-3 rounded-full border px-4 py-3.5 transition-colors ${error ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-border bg-surface-alt/70"}`}>
                <Mail className={`h-5 w-5 ${error ? "text-[#9A3412] dark:text-[#FB923C]" : "text-text-muted"}`} />
                <input
                  type={inputType}
                  value={value}
                  onChange={(e) => {
                    setValue(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder={inputPlaceholder}
                  className="w-full border-none bg-transparent text-base text-text-primary outline-none placeholder:text-text-muted"
                />
              </label>
            )}
            {error && (
              <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#9A3412] dark:text-[#FB923C]">
                <AlertCircle className="h-4 w-4" />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={!!validate() || isSubmitting}
              className={`mt-6 flex w-full items-center justify-center gap-2 rounded-full px-4 py-3.5 text-lg font-bold text-[#FFFDF9] shadow-[0_12px_30px_-8px_rgba(194,89,63,0.45)] transition hover:opacity-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-rose sm:text-xl ${validate() || isSubmitting ? "cursor-not-allowed bg-surface-alt text-text-muted shadow-none" : ""}`}
              style={!validate() && !isSubmitting ? { backgroundImage: `var(--brand-gradient)` } : {}}
            >
              {isSubmitting ? "Sending code…" : "Next"}
              <span aria-hidden>&rarr;</span>
            </button>
          </form>

          <div className="mt-7 flex items-center justify-center gap-2 text-sm text-text-secondary">
            <ShieldCheck className="h-4 w-4 text-primary-rose" />
            <p>{privacyText}</p>
          </div>

          <p className="mt-6 text-center sm:mt-10">
            <Link
              href="/auth"
              className="text-sm font-medium text-text-secondary transition hover:text-text-primary hover:underline"
            >
              &larr; Back
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

