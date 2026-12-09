"use client";

import { Suspense, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Check, CheckCircle2 } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import { authForm, authSplit, inputClass } from "@/lib/auth-form-styles";
import { ApiError } from "@/lib/api/client";
import {
  AUTH_ENTRY_PATH,
  buildVerifyPath,
  persistAuthMethod,
} from "@/lib/auth-flow-navigation";
import { requestIdentifierOtp } from "@/lib/otp-flow";

// ─── Comprehensive email validation ─────────────────────────────────────────
function validateEmail(raw: string): string {
  const v = raw.trim();

  if (!v) return "Email address is required";
  if (v.length > 254) return "Email address is too long";
  if (v.includes(" ")) return "Email address must not contain spaces";
  if (!v.includes("@")) return "Email must contain '@'";

  const [local, ...domainParts] = v.split("@");
  const domain = domainParts.join("@"); // handle edge cases

  if (!local) return "The part before '@' is missing";
  if (local.length > 64) return "The part before '@' is too long";
  if (!domain) return "The part after '@' is missing";
  if (local.startsWith(".") || local.endsWith(".")) return "Email cannot start or end with a dot before '@'";
  if (local.includes("..")) return "Email cannot have consecutive dots before '@'";

  if (!domain.includes(".")) return "Domain must include a dot (e.g. gmail.com)";
  if (domain.startsWith(".") || domain.endsWith(".")) return "Domain cannot start or end with a dot";
  if (domain.includes("..")) return "Domain cannot have consecutive dots";

  const tld = domain.split(".").pop() ?? "";
  if (tld.length < 2) return "Domain extension must be at least 2 characters (e.g. .com)";
  if (!/^[a-zA-Z]+$/.test(tld)) return "Domain extension must contain only letters";

  // Full RFC-style regex as final guard
  const RFC_EMAIL = /^[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-zA-Z0-9!#$%&'*+/=?^_`{|}~-]+)*@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
  if (!RFC_EMAIL.test(v)) return "Please enter a valid email address";

  return ""; // valid
}

function EmailScreenContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const backHref = AUTH_ENTRY_PATH;
  const [email, setEmail] = useState(() => searchParams.get("email") ?? "");
  const [error, setError] = useState("");
  const [touched, setTouched] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    persistAuthMethod("email");
  }, []);

  const currentError = touched ? validateEmail(email) : "";
  const isValid = validateEmail(email) === "";

  const handleChange = (val: string) => {
    setEmail(val);
    if (touched) setError(validateEmail(val));
  };

  const handleBlur = () => {
    setTouched(true);
    setError(validateEmail(email));
  };

  const handleNext = async () => {
    setTouched(true);
    const err = validateEmail(email);
    setError(err);
    if (err) return;

    const trimmed = email.trim();
    setIsSubmitting(true);
    try {
      await requestIdentifierOtp("email", trimmed);
      router.push(buildVerifyPath("email", trimmed));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Failed to send verification code.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayError = error || currentError;

  return (
    <div className={authSplit.root}>
      {/* Left: hero */}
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
              Your gateway to <span className="italic font-normal text-[#FBA92A]">authentic</span> bonds.
            </h1>
            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-[#F5EFE6]/85 md:mt-3 md:text-base">
              A single secure inbox connects you directly to our verified, intentional dating space. Let&apos;s make it private and safe.
            </p>
          </div>
        </div>
      </section>

      {/* Right: panel + card */}
      <section className={`${authSplit.formPanel} text-text-primary selection:bg-primary-rose/20 selection:text-primary-rose`}>
        <div className={authSplit.formInner}>
        <div className={authForm.card}>
          <header className="mb-5 text-center md:mb-6">
            <h2 className={authForm.title}>Continue with email</h2>
          </header>

            {/* Form */}
            <form 
              onSubmit={(e) => {
                e.preventDefault();
                handleNext();
              }}
              className="flex flex-col space-y-4 md:space-y-5"
            >
              <div className="space-y-1.5 text-left md:space-y-2">
                <label htmlFor="email-input" className={authForm.label}>
                  Email Address
                </label>

                <div className="group relative">
                  <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center md:left-5">
                    <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 transition-colors md:h-5 md:w-5 ${displayError ? "text-[#9A3412] dark:text-[#FB923C]" : isValid && email ? "text-[#2D7A4F] dark:text-[#6CC08E]" : "text-text-secondary group-focus-within:text-primary-rose"}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  {email && (
                    <div className="pointer-events-none absolute inset-y-0 right-4 flex items-center md:right-5">
                      {isValid
                        ? <CheckCircle2 className="h-4 w-4 text-[#2D7A4F] dark:text-[#6CC08E] md:h-5 md:w-5" />
                        : touched && <AlertCircle className="h-4 w-4 text-[#9A3412] dark:text-[#FB923C] md:h-5 md:w-5" />
                      }
                    </div>
                  )}
                  <input
                    id="email-input"
                    type="email"
                    value={email}
                    onChange={(e) => handleChange(e.target.value)}
                    onBlur={handleBlur}
                    placeholder="name@example.com"
                    autoComplete="email"
                    className={`${inputClass(!!displayError, false)} pl-11 pr-11 md:pl-12 md:pr-12`}
                  />
                </div>

                {displayError && (
                  <p className="ml-1 flex items-center gap-1.5 text-[10px] font-medium text-[#9A3412] dark:text-[#FB923C] md:text-xs">
                    <AlertCircle className="h-3 w-3 shrink-0 md:h-3.5 md:w-3.5" />
                    {displayError}
                  </p>
                )}
              </div>

              {/* Next Button */}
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

export default function EmailScreen() {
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
      <EmailScreenContent />
    </Suspense>
  );
}
