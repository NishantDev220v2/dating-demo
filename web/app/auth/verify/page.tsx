"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Check, Clock } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import { authForm, authSplit, otpClass } from "@/lib/auth-form-styles";
import type { AuthMethod } from "@/lib/api/auth";
import { toIdentifier } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";
import { resolvePostLoginPath } from "@/lib/auth-routes";
import { saveAuthSession } from "@/lib/auth-session";
import {
  getIdentifierEntryPath,
  persistAuthMethod,
  resolveAuthMethodFromSearchParams,
} from "@/lib/auth-flow-navigation";
import {
  readOtpFlow,
  requestIdentifierOtp,
  verifyIdentifierOtp,
} from "@/lib/otp-flow";

function VerifyFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const method = resolveAuthMethodFromSearchParams(searchParams);
  const rawContact =
    method === "phone"
      ? searchParams.get("phone")
      : searchParams.get("email");
  const contactValue = rawContact
    ? decodeURIComponent(rawContact.replace(/\+/g, " "))
    : null;
  const displayContact = contactValue;
  const backHref = contactValue
    ? `${getIdentifierEntryPath(method)}?${method === "phone" ? "phone" : "email"}=${encodeURIComponent(contactValue)}`
    : getIdentifierEntryPath(method);

  useEffect(() => {
    persistAuthMethod(method);
  }, [method]);

  useEffect(() => {
    if (!contactValue) return;
    const identifier = toIdentifier(method, contactValue);
    const stored = readOtpFlow();
    if (stored?.identifier === identifier && stored.method === method) return;

    void requestIdentifierOtp(method, contactValue).catch(() => {
      // User can still tap Resend Code if this fails.
    });
  }, [contactValue, method]);

  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const submittingRef = useRef(false);
  const [timeLeft, setTimeLeft] = useState(299); // 4:59 in seconds

  useEffect(() => {
    if (timeLeft <= 0) return;
    const intervalId = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(intervalId);
  }, [timeLeft]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const isComplete = otp.every((d) => d !== "");

  const handleChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    if (error) setError("");
    if (digit && index < 5) inputRefs.current[index + 1]?.focus();

    const completedCode = next.join("");
    if (completedCode.length === 6 && contactValue) {
      void handleVerify(completedCode);
    }
  };

  const handleKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = [...otp];
    for (let i = 0; i < 6; i++) next[i] = pasted[i] ?? "";
    setOtp(next);
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();

    if (pasted.length === 6 && contactValue) {
      void handleVerify(pasted);
    }
  };

  const handleResend = async () => {
    if (!contactValue) {
      setError("Missing contact info. Go back and enter your details again.");
      return;
    }

    setIsResending(true);
    setResendMessage("");
    setError("");
    try {
      await requestIdentifierOtp(method, contactValue);
      setResendMessage("A new code has been sent.");
      setTimeLeft(299); // Reset the timer!
    } catch (e) {
      setError(
        e instanceof ApiError ? e.message : "Failed to resend code. Try again.",
      );
    } finally {
      setIsResending(false);
    }
  };

  async function handleVerify(codeToVerify?: string) {
    const code = codeToVerify ?? otp.join("");
    if (code.length < 6) {
      setError("Please enter all 6 digits of the verification code.");
      return;
    }

    if (!contactValue) {
      setError("Missing contact info. Go back and enter your details again.");
      return;
    }

    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setError("");
    setResendMessage("");
    try {
      const result = await verifyIdentifierOtp(method, contactValue, code);
      await saveAuthSession(result.accessToken, result.user);
      router.push(
        resolvePostLoginPath(result.user, searchParams.get("redirect")),
      );
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
      } else {
        setError("Verification failed. Please try again.");
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  return (
    <div className={authSplit.root}>
      <section className={authSplit.hero}>
        <Image
          src="/images/amoura-auth-hero.jpg"
          alt="Couple strolling through a sunlit colonnade"
          fill
          priority
          className="object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#14100E]/85 via-[#14100E]/30 to-[#14100E]/30 md:from-[#14100E]/82 md:via-[#14100E]/25 md:to-[#14100E]/35"
          aria-hidden
        />



        <div className="relative z-10 flex h-full min-h-0 flex-col justify-between p-5 text-[#FBF8F3] md:p-8 lg:p-10 xl:p-12">
          <div className="flex items-center">
            <AppLogo variant="lockup" tone="light" />
          </div>

          <div className="mt-4 max-w-xl pb-1 md:mt-0 md:pb-2">
            <div
              className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#FBF8F3]/25 bg-[#181310]/45 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F5EFE6] shadow-sm backdrop-blur-md md:mb-4 md:gap-2.5 md:px-4 md:py-1.5 md:text-[11px]"
            >
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-rose text-[#FFFDF9] md:h-[18px] md:w-[18px]"
                aria-hidden
              >
                <Check className="h-2.5 w-2.5 stroke-3 md:h-3 md:w-3" />
              </span>
              Secure verification
            </div>
            <h1 className="font-display text-3xl font-semibold leading-[1.06] tracking-tight sm:text-4xl md:text-[clamp(2.25rem,4vw,3.5rem)] lg:text-[clamp(2.5rem,3.8vw,4rem)]">
              Confirm it&apos;s{" "}
              <span className="italic font-normal text-[#FBA92A]">you.</span>
            </h1>
          </div>
        </div>
      </section>

      <section className={`${authSplit.formPanel} text-text-primary selection:bg-primary-rose/20 selection:text-primary-rose`}>
        <div className={authSplit.formInner}>
        <div className={authForm.card}>
          <header className="mb-5 text-center md:mb-6">
            <h2 className={authForm.title}>Enter your code</h2>
            {displayContact ? (
              <p className={authForm.subtitle}>
                <span className="font-semibold break-all text-text-primary dark:text-white">
                  {displayContact}
                </span>
              </p>
            ) : null}
          </header>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerify();
            }}
            className="flex flex-col space-y-4 md:space-y-5"
          >
            <div className="grid grid-cols-6 gap-2 md:gap-2.5">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  maxLength={1}
                  type="text"
                  inputMode="numeric"
                  value={digit}
                  autoFocus={index === 0}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  aria-label={`Digit ${index + 1}`}
                  className={otpClass(!!error)}
                />
              ))}
            </div>

            {error && (
              <p className="flex items-center gap-1.5 text-[10px] font-medium text-[#9A3412] dark:text-[#FB923C] md:text-xs">
                <AlertCircle className="h-3 w-3 shrink-0 md:h-3.5 md:w-3.5" />
                {error}
              </p>
            )}

            {resendMessage && !error && (
              <p className="text-center text-[10px] font-medium text-[#2D7A4F] dark:text-[#6CC08E] md:text-xs">
                {resendMessage}
              </p>
            )}

            <div className="flex flex-col items-center gap-2.5 md:gap-3.5">
              <div className="flex items-center gap-2 rounded-full border border-primary-rose/15 bg-primary-rose/6 px-4 py-1.5 md:px-5 md:py-2">
                <Clock className="h-3.5 w-3.5 text-primary-rose md:h-4 md:w-4" />
                <p className="text-[10px] font-medium text-text-secondary md:text-xs">
                  {timeLeft > 0 ? (
                    <>
                      Code expires in{" "}
                      <span className="font-bold text-primary-rose">
                        {formatTime(timeLeft)}
                      </span>
                    </>
                  ) : (
                    <span className="font-bold text-[#9A3412] dark:text-[#FB923C] animate-pulse">
                      Code expired
                    </span>
                  )}
                </p>
              </div>
              <p className="text-[10px] font-medium text-text-secondary md:text-xs">
                Didn&apos;t receive the code?{" "}
                <button
                  type="button"
                  disabled={isResending || !contactValue}
                  onClick={handleResend}
                  className="font-bold text-primary-rose hover:underline disabled:opacity-50"
                >
                  {isResending ? "Sending…" : "Resend Code"}
                </button>
              </p>
            </div>

            <div className="flex flex-col gap-2 md:gap-2.5">
              <button
                type="submit"
                disabled={isSubmitting || !isComplete || !contactValue}
                className={authForm.btnPrimary}
              >
                {isSubmitting ? "Verifying…" : "Continue"}
              </button>
              <div className="text-center">
                <Link
                  href={backHref}
                  className={authForm.exitLink}
                >
                  Go Back
                </Link>
              </div>
            </div>

          </form>
        </div>
        </div>
      </section>
    </div>
  );
}

export default function VerifyScreen() {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-dvh w-full items-center justify-center bg-background"
          aria-busy
          aria-label="Loading"
        />
      }
    >
      <VerifyFlow />
    </Suspense>
  );
}
