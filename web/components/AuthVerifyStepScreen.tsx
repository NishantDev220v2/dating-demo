"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { requestOtp, verifyOtp, type AuthMethod } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { resolvePostLoginPath } from "@/lib/auth-routes";
import { saveAuthSession } from "@/lib/auth-session";
import { getIdentifierEntryPath } from "@/lib/auth-flow-navigation";
import AppLogo from "@/components/AppLogo";

const LOGIN_FLOW_SRC = "/images/amoura-auth-hero.jpg";

const C = {
  pink: "var(--primary-rose)",
  pinkDeep: "#E11D48",
  navy: "var(--text-primary)",
  muted: "var(--text-secondary)",
} as const;

type Props = {
  mode?: "signup" | "signin";
  method?: "email" | "phone";
  email?: string;
};

import { 
  Mail, 
  Phone, 
  Clock, 
  ArrowLeft ,
  AlertCircle
} from "lucide-react";


export default function AuthVerifyStepScreen({
  mode = "signup",
  method = "email",
  email: emailProp,
}: Props) {
  const searchParams = useSearchParams();
  const isSignup = mode === "signup";
  const isPhoneMethod = method === "phone";
  const authMethod: AuthMethod = isPhoneMethod ? "phone" : "email";
  const contactValue =
    searchParams.get("email") ??
    searchParams.get("phone") ??
    emailProp ??
    null;
  const displayContact = contactValue
    ? decodeURIComponent(contactValue.replace(/\+/g, " "))
    : null;
  const heading = isPhoneMethod ? "Verify Your Phone" : "Verify Your Email";
  const subLine = "Enter the 6-digit code sent to";
  const backLabel = isPhoneMethod ? "Back to phone" : "Back to email";
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [otpError, setOtpError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const router = useRouter();

  const onOtpChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    if (otpError) setOtpError("");

    if (digit && index < inputRefs.current.length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const onOtpKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const onOtpPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, otp.length);
    if (!pasted) return;

    const next = [...otp];
    for (let i = 0; i < otp.length; i += 1) {
      next[i] = pasted[i] ?? "";
    }
    setOtp(next);

    const focusIndex = Math.min(pasted.length, otp.length - 1);
    inputRefs.current[focusIndex]?.focus();
  };

  const onResend = async () => {
    if (!displayContact) {
      setOtpError("Missing contact info. Go back and try again.");
      return;
    }

    setIsResending(true);
    setOtpError("");
    try {
      await requestOtp(mode, authMethod, displayContact);
    } catch (e) {
      setOtpError(
        e instanceof ApiError ? e.message : "Failed to resend code.",
      );
    } finally {
      setIsResending(false);
    }
  };

  const onSubmitOtp = async () => {
    const code = otp.join("");
    if (code.length < 6) {
      setOtpError("Please enter all 6 digits.");
      return;
    }

    if (!displayContact) {
      setOtpError("Missing contact info. Go back and try again.");
      return;
    }

    setIsSubmitting(true);
    setOtpError("");
    try {
      const result = await verifyOtp(mode, authMethod, displayContact, code);
      await saveAuthSession(result.accessToken, result.user);
      router.push(
        resolvePostLoginPath(result.user, searchParams.get("redirect")),
      );
    } catch (e) {
      setOtpError(
        e instanceof ApiError ? e.message : "Verification failed. Try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isOtpComplete = otp.every(digit => digit !== "");

  return (
    <div className="flex min-h-dvh w-full flex-col bg-page-bg text-text-primary lg:flex-row">
      <div className="relative hidden min-h-[170px] w-full shrink-0 overflow-hidden sm:min-h-[260px] lg:block lg:min-h-0 lg:w-1/2">
        <Image
          src={LOGIN_FLOW_SRC}
          alt=""
          fill
          className="object-cover object-center"
          sizes="(min-width: 1024px) 50vw, 100vw"
          priority
        />
        <div className="absolute inset-0 bg-[#14100E]/35" aria-hidden />
        <div className="absolute left-4 top-4 flex items-center gap-2 sm:left-8 sm:top-8">
          <AppLogo variant="lockup" tone="light" />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden p-6 pb-8 sm:block sm:p-8 sm:pb-10 lg:p-10 lg:pb-12">
          <h2 className="font-display max-w-md text-4xl font-semibold leading-tight tracking-tight text-[#FBF8F3] sm:text-5xl">
            {isPhoneMethod ? "Almost there." : "One more step."}
          </h2>
          <p className="mt-3 max-w-sm text-base leading-relaxed text-[#F5EFE6]/85 sm:text-lg">
            {isPhoneMethod
              ? "Enter your OTP to verify your phone and continue your profile setup."
              : "Enter your OTP to verify your email and keep your account secure."}
          </p>
        </div>
      </div>

      <div className="relative flex w-full flex-1 flex-col bg-page-bg lg:w-1/2">
        <div className="mx-auto flex w-full max-w-[620px] flex-1 flex-col px-4 pb-7 pt-6 sm:px-8 sm:pb-10 sm:pt-8 lg:px-10 lg:pb-10 lg:pt-10">
          <div className="mx-auto mt-5 w-full max-w-[580px] rounded-3xl border border-border bg-surface px-5 py-7 shadow-[0_20px_50px_-18px_rgba(34,24,20,0.16)] sm:mt-8 sm:px-8 sm:py-8">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary-rose/10">
              {isPhoneMethod ? (
                <Phone className="h-10 w-10 text-primary-rose" />
              ) : (
                <Mail className="h-10 w-10 text-primary-rose" />
              )}
            </div>

            <h1 className="font-display text-center text-[1.9rem] font-semibold tracking-tight text-text-primary sm:text-[2.2rem]">
              {heading}
            </h1>
            <p className="mt-2 text-center text-base leading-relaxed text-text-secondary sm:text-[15px]">
              {subLine}
              <br />
              <span className="font-semibold text-primary-rose break-all">
                {displayContact ?? "your account"}
              </span>{" "}
              to continue.
            </p>

            <div className="mt-6 flex items-center justify-center gap-2.5 sm:gap-3">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(event) => onOtpChange(index, event.target.value)}
                  onKeyDown={(event) => onOtpKeyDown(index, event)}
                  onPaste={onOtpPaste}
                  autoFocus={index === 0}
                  className={`h-14 w-12 rounded-xl border text-center text-2xl font-semibold outline-none transition-all focus:ring-4 sm:h-16 sm:w-14 ${otpError ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915] text-[#9A3412] dark:text-[#FB923C] focus:ring-[#9A3412]/12" : "border-border bg-surface-alt text-text-primary focus:border-primary-rose focus:ring-primary-rose/10"}`}
                  aria-label={`Verification digit ${index + 1}`}
                />
              ))}
            </div>
            {otpError ? (
              <p className="mt-4 flex items-center justify-center gap-1.5 text-sm font-medium text-[#9A3412] dark:text-[#FB923C]">
                <AlertCircle className="h-4 w-4" />
                {otpError}
              </p>
            ) : null}

            <p className="mt-5 flex items-center justify-center gap-1.5 text-sm text-text-secondary">
              <Clock className="h-4 w-4 text-primary-rose" />
              Code expires in <span className="font-semibold text-primary-rose">04:59</span>
            </p>

            <div className="mt-6 border-t border-border pt-5 text-center text-sm text-text-secondary">
              Didn&apos;t get anything? No worries, let&apos;s try again.
              <br />
              <button
                type="button"
                disabled={isResending || !displayContact}
                onClick={onResend}
                className="mt-1 font-semibold text-primary-rose hover:underline disabled:opacity-50"
              >
                {isResending ? "Sending…" : "Resend Code"}
              </button>
            </div>

            <button
              type="button"
              onClick={onSubmitOtp}
              disabled={!isOtpComplete || isSubmitting || !displayContact}
              className={`mt-6 flex w-full items-center justify-center rounded-full px-4 py-3.5 text-lg font-bold text-[#FFFDF9] shadow-[0_12px_30px_-8px_rgba(194,89,63,0.45)] transition hover:opacity-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-rose sm:text-xl ${!isOtpComplete || isSubmitting ? "cursor-not-allowed bg-surface-alt text-text-muted shadow-none" : ""}`}
              style={isOtpComplete && !isSubmitting ? { backgroundImage: `var(--brand-gradient)` } : {}}
            >
              {isSubmitting ? "Verifying…" : "Verify & Continue"}
            </button>
          </div>

          <p className="mt-4 text-center sm:mt-6">
            <Link
              href={getIdentifierEntryPath(isPhoneMethod ? "phone" : "email")}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-text-secondary transition hover:bg-surface-alt hover:text-text-primary"
            >
              <span aria-hidden>&larr;</span>
              {backLabel}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
