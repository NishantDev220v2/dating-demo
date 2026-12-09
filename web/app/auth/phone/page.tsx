"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import type { Value } from "react-phone-number-input";
import AppLogo from "@/components/AppLogo";
import PhoneNumberField, {
  parseInitialPhoneValue,
  validatePhoneValue,
} from "@/components/auth/PhoneNumberField";
import { authForm, authSplit } from "@/lib/auth-form-styles";
import { ApiError } from "@/lib/api/client";
import {
  AUTH_ENTRY_PATH,
  buildVerifyPath,
  persistAuthMethod,
} from "@/lib/auth-flow-navigation";
import { requestIdentifierOtp } from "@/lib/otp-flow";

function PhoneScreenContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const backHref = AUTH_ENTRY_PATH;
  const [phone, setPhone] = useState<Value | undefined>(() =>
    parseInitialPhoneValue(searchParams.get("phone")),
  );
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    persistAuthMethod("phone");
  }, []);

  const currentError = touched ? validatePhoneValue(phone) : "";
  const isValid = validatePhoneValue(phone) === "";

  const handleChange = (val?: Value) => {
    setPhone(val);
    if (touched) setError(validatePhoneValue(val));
  };

  const handleBlur = () => {
    setTouched(true);
    setError(validatePhoneValue(phone));
  };

  const handleNext = async () => {
    setTouched(true);
    const err = validatePhoneValue(phone);
    setError(err);
    if (err || !phone) return;

    setIsSubmitting(true);
    try {
      await requestIdentifierOtp("phone", phone);
      router.push(buildVerifyPath("phone", phone));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to send verification code.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayError = error || currentError;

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
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#FBF8F3]/25 bg-[#181310]/45 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#F5EFE6] shadow-sm backdrop-blur-md md:mb-4 md:gap-2.5 md:px-4 md:py-1.5 md:text-[11px]">
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-rose text-[#FFFDF9] md:h-[18px] md:w-[18px]"
                aria-hidden
              >
                <Check className="h-2.5 w-2.5 stroke-3 md:h-3 md:w-3" />
              </span>
              Verified Secure
            </div>
            <h1 className="font-display text-3xl font-semibold leading-[1.06] tracking-tight sm:text-4xl md:text-[clamp(2.25rem,4vw,3.5rem)] lg:text-[clamp(2.5rem,3.8vw,4rem)]">
              A direct link to <span className="italic font-normal text-[#FBA92A]">real moments.</span>
            </h1>
            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-[#F5EFE6]/85 md:mt-3 md:text-base">
              Verifying your device safeguards your conversations and ensures that every match you find is a real, active member.
            </p>
          </div>
        </div>
      </section>

      <section className={`${authSplit.formPanel} text-text-primary selection:bg-primary-rose/20 selection:text-primary-rose`}>
        <div className={authSplit.formInner}>
          <div className={authForm.card}>
            <header className="mb-5 text-center md:mb-6">
              <h2 className={authForm.title}>Continue with phone</h2>
            </header>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleNext();
              }}
              className="flex flex-col space-y-4 md:space-y-5"
            >
              <div className="space-y-1.5 text-left md:space-y-2">
                <label htmlFor="phone-input" className={authForm.label}>
                  Phone Number
                </label>

                <PhoneNumberField
                  id="phone-input"
                  value={phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={!!displayError}
                  success={isValid && !!phone}
                />

                {displayError && (
                  <p className="ml-1 flex items-center gap-1.5 text-[10px] font-medium text-[#9A3412] dark:text-[#FB923C] md:text-xs">
                    <AlertCircle className="h-3 w-3 shrink-0 md:h-3.5 md:w-3.5" />
                    {displayError}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2 md:gap-2.5">
                <button
                  type="submit"
                  disabled={(touched && !isValid) || isSubmitting}
                  className={authForm.btnPrimary}
                >
                  {isSubmitting ? "Sending code…" : "Continue"}
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
                <div className="text-center">
                  <Link href={backHref} className={authForm.exitLink}>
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

export default function PhoneScreen() {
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
      <PhoneScreenContent />
    </Suspense>
  );
}
