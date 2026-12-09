"use client";

import { useState, useMemo, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Check } from "lucide-react";
import AppLogo from "@/components/AppLogo";
import { authForm, inputClass } from "@/lib/auth-form-styles";
import { CustomSelect } from "@/components/ui/custom-select";
import { completeProfileStep1 } from "@/lib/api/profile";
import { fetchGenders } from "@/lib/api/reference";
import { ApiError } from "@/lib/api/client";
import { clearAuthSession, getAuthUser } from "@/lib/auth-session";
import { getSetupProgressForRoute } from "@/lib/setup-steps";
import { formatDobForApi, mapUiGenderToId } from "@/lib/setup-utils";
import { clearSetupDraft, useSetupDraft } from "@/lib/hooks/use-setup-draft";

const STEP_PROGRESS = getSetupProgressForRoute(1);
// ─── Constants ───────────────────────────────────────────────────────────────

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const GENDER_OPTIONS = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "non-binary", label: "Non-binary" },
  { value: "other", label: "Other" },
];

// ─── DOB Picker ──────────────────────────────────────────────────────────────

interface DOBValue { day: string; month: string; year: string; }

function validateDOB({ day, month, year }: DOBValue): string {
  if (!day || !month || !year) return "Please select your complete date of birth";

  const d = parseInt(day, 10);
  const m = parseInt(month, 10);
  const y = parseInt(year, 10);

  const date = new Date(y, m - 1, d);
  const isReal =
    date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  if (!isReal) return "This date doesn't exist (e.g. Feb 30)";

  const today = new Date();
  let age = today.getFullYear() - y;
  const mDiff = today.getMonth() - (m - 1);
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) age--;

  if (age < 18) return "You must be at least 18 years old to join";
  if (age > 120) return "Please enter a valid date of birth";
  return "";
}

function getDaysInMonth(month: string, year: string): number {
  const m = parseInt(month, 10);
  const y = parseInt(year, 10);
  if (!m) return 31;
  if (!y) return new Date(2000, m, 0).getDate();
  return new Date(y, m, 0).getDate();
}

function DOBPicker({
  value,
  onChange,
  error,
  touched,
}: {
  value: DOBValue;
  onChange: (v: DOBValue) => void;
  error?: string;
  touched?: boolean;
}) {
  const currentYear = new Date().getFullYear();
  const maxYear = currentYear - 18;
  const daysInMonth = getDaysInMonth(value.month, value.year);

  const dayOptions = useMemo(
    () =>
      Array.from({ length: daysInMonth }, (_, i) => {
        const d = String(i + 1).padStart(2, "0");
        return { value: d, label: d };
      }),
    [daysInMonth]
  );

  const monthOptions = useMemo(
    () =>
      MONTHS.map((m, i) => ({
        value: String(i + 1).padStart(2, "0"),
        label: m,
      })),
    []
  );

  const yearOptions = useMemo(
    () =>
      Array.from({ length: maxYear - 1900 + 1 }, (_, i) => {
        const y = String(maxYear - i);
        return { value: y, label: y };
      }),
    [maxYear]
  );

  const hasError: boolean = !!touched && !!error;

  return (
    <div className="space-y-1">
      <label className={authForm.label}>Date of Birth</label>

      {/* Three-column picker */}
      <div className="grid grid-cols-[2.2fr_3.2fr_2.6fr] gap-1.5 md:gap-2">
        {/* Day */}
        <CustomSelect
          value={value.day}
          placeholder="DD"
          options={dayOptions}
          onChange={(day) => onChange({ ...value, day })}
          hasError={hasError}
          size="sm"
          align="left"
          ariaLabel="Day"
        />

        {/* Month */}
        <CustomSelect
          value={value.month}
          placeholder="Month"
          options={monthOptions}
          onChange={(month) => {
            const newDays = getDaysInMonth(month, value.year);
            const currentDay = parseInt(value.day, 10);
            const day = currentDay > newDays ? "" : value.day;
            onChange({ ...value, month, day });
          }}
          hasError={hasError}
          size="sm"
          align="center"
          ariaLabel="Month"
        />

        {/* Year */}
        <CustomSelect
          value={value.year}
          placeholder="YYYY"
          options={yearOptions}
          onChange={(year) => {
            const newDays = getDaysInMonth(value.month, year);
            const currentDay = parseInt(value.day, 10);
            const day = currentDay > newDays ? "" : value.day;
            onChange({ ...value, year, day });
          }}
          hasError={hasError}
          size="sm"
          align="right"
          ariaLabel="Year"
        />
      </div>

      {/* Error / hint */}
      {hasError && error ? (
        <p className="ml-1 flex items-center gap-1.5 text-xs font-medium text-[#9A3412] dark:text-[#FB923C]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      ) : (
        <p className="ml-1 text-[10px] text-text-secondary">Must be 18+ years old</p>
      )}
    </div>
  );
}

// ─── Types ───────────────────────────────────────────────────────────────────

type FieldErrors = Partial<
  Record<"firstName" | "lastName" | "email" | "dob" | "gender", string>
>;

// ─── InputField ─────────────────────────────────────────────────────────────

function InputField({
  label,
  placeholder,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
}: {
  label: string;
  placeholder: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
}) {
  return (
    <div className="space-y-1">
      <label className={authForm.label}>{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        className={inputClass(!!error, undefined, true)}
      />
      {error && (
        <p className="ml-1 flex items-center gap-1.5 text-xs font-medium text-[#9A3412] dark:text-[#FB923C]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function ProfileSetupScreen() {
  const router = useRouter();
  const [draft, patchDraft] = useSetupDraft();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dob, setDob] = useState<DOBValue>({ day: "", month: "", year: "" });
  const [gender, setGender] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [isEmailLocked, setIsEmailLocked] = useState(false);
  const [genders, setGenders] = useState<{ _id: string; name: string }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FieldErrors, boolean>>>({});

  // Restore draft on mount
  useEffect(() => {
    const s1 = draft.step1;
    if (s1?.firstName) setFirstName(s1.firstName);
    if (s1?.lastName) setLastName(s1.lastName);
    if (s1?.dob) setDob(s1.dob);
    if (s1?.gender) setGender(s1.gender);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const user = getAuthUser();
    const locked = Boolean(user?.email?.trim());
    setIsEmailLocked(locked);
    if (locked && user?.email) setVerifiedEmail(user.email);
    fetchGenders()
      .then((items) =>
        setGenders(
          items.map((g) => ({
            _id: g._id,
            name: g.name ?? "",
          })),
        ),
      )
      .catch(() => {});
  }, []);

  // ─ Validators ─────────────────────────────────────────────────────────────

  const getErrors = (): FieldErrors => {
    const e: FieldErrors = {};

    if (!firstName.trim()) {
      e.firstName = "First name is required";
    } else if (firstName.trim().length < 2) {
      e.firstName = "First name must be at least 2 characters";
    } else if (!/^[a-zA-Z\s'-]+$/.test(firstName.trim())) {
      e.firstName = "Only letters, hyphens, or apostrophes allowed";
    }

    if (!lastName.trim()) {
      e.lastName = "Last name is required";
    } else if (!/^[a-zA-Z\s'-]+$/.test(lastName.trim())) {
      e.lastName = "Only letters, hyphens, or apostrophes allowed";
    }

    if (!verifiedEmail.trim()) {
      e.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(verifiedEmail.trim())) {
      e.email = "Email must be a valid email";
    }

    const dobErr = validateDOB(dob);
    if (dobErr) e.dob = dobErr;

    if (!gender) e.gender = "Please select your gender";

    return e;
  };

  const touchField = (field: keyof FieldErrors) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const e = getErrors();
    setErrors((prev) => ({ ...prev, [field]: e[field] }));
  };

  const isFormValid = Object.keys(getErrors()).length === 0;

  const handleNext = async () => {
    const allTouched: Partial<Record<keyof FieldErrors, boolean>> = {
      firstName: true, lastName: true, email: true, dob: true, gender: true,
    };
    setTouched(allTouched);
    const e = getErrors();
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    const genderId = mapUiGenderToId(genders, gender);
    if (!genderId) {
      setSubmitError("Could not match gender. Please try another option.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");
    try {
      await completeProfileStep1({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: verifiedEmail.trim(),
        dob: formatDobForApi(dob.day, dob.month, dob.year),
        gender: genderId,
      });
      router.push("/auth/setup/step2");
    } catch (err) {
      setSubmitError(
        err instanceof ApiError ? err.message : "Failed to save profile.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOutAndExit = async () => {
    setIsSubmitting(true);
    try {
      clearSetupDraft();
      await clearAuthSession();
      router.push("/auth");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="app-shell flex w-full flex-col overflow-hidden overscroll-none bg-background text-text-primary selection:bg-primary-rose/20 selection:text-primary-rose md:flex-row">
      <section className="relative hidden shrink-0 overflow-hidden md:block md:h-full md:min-h-0 md:w-[60%]">
        <Image
          src={authForm.setupHeroImage}
          alt="Profile setup"
          fill
          priority
          className="object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#14100E]/85 via-[#14100E]/30 to-[#14100E]/30 md:from-[#14100E]/82 md:via-[#14100E]/25 md:to-[#14100E]/35"
          aria-hidden
        />



        <div className="relative z-10 flex h-full min-h-0 flex-col justify-between p-5 text-[#FBF8F3] md:h-full md:min-h-0 md:p-8 lg:p-10 xl:p-12">
          <div className="flex items-center">
            <AppLogo variant="lockup" tone="light" />
          </div>

          <div className="mt-4 max-w-xl pb-1 md:mt-0 md:pb-2">
            <h1 className="font-display text-3xl font-semibold leading-[1.06] tracking-tight sm:text-4xl md:text-[clamp(2.25rem,4vw,3.5rem)] lg:text-[clamp(2.5rem,3.8vw,4rem)]">
              Let&apos;s establish the <span className="italic font-normal text-[#FBA92A]">first step.</span>
            </h1>
            <p className="mt-2 max-w-md font-sans text-sm leading-relaxed text-[#F5EFE6]/85 md:mt-3 md:text-base">
              Your name and birth date represent the initial roots of your profile. Authenticity in detail creates intentional matches.
            </p>
          </div>
        </div>
      </section>

      <section className={authForm.panelScroll}>
        {/* Ambient Decorative Edge Shapes */}
        <div className="pointer-events-none absolute -right-24 -top-24 h-48 w-48 rounded-full bg-primary-rose/10 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-20 h-44 w-44 rounded-full bg-secondary-coral/15 blur-3xl" />

        <div className={authForm.setupCard}>
          <div className={authForm.setupHeader}>
            <div className="mb-3 md:mb-4">
              <div className="mb-1.5 flex items-center justify-between">
                <span className={authForm.progressLabel}>{STEP_PROGRESS.label}</span>
                <div className="flex items-center gap-2.5">
                  <span className={authForm.progressMeta}>
                    {STEP_PROGRESS.percent}% Complete
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOutAndExit}
                    disabled={isSubmitting}
                    className="text-[10px] font-bold uppercase tracking-wider text-text-secondary hover:text-[#9A3412] dark:hover:text-[#FB923C] transition-colors"
                    title="Log out and use a different account"
                  >
                    Log Out
                  </button>
                </div>
              </div>
              <div className={authForm.progressTrack}>
                <div
                  className={authForm.progressFill}
                  style={{ width: STEP_PROGRESS.width }}
                />
              </div>
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className={authForm.stepTitle}>Build Profile</h2>
              <p className={authForm.stepSubtitle}>
                All fields are required. Scroll down to see more fields.
              </p>
            </div>
          </div>

          <div className={authForm.setupBody}>
            <div className="space-y-3">
              <InputField
                label="First Name"
                placeholder="Enter your first name"
                value={firstName}
                onChange={(v) => {
                  setFirstName(v);
                  patchDraft({ step1: { firstName: v } });
                  if (touched.firstName) setErrors((prev) => ({ ...prev, firstName: getErrors().firstName }));
                }}
                onBlur={() => touchField("firstName")}
                error={touched.firstName ? errors.firstName : undefined}
              />

              <InputField
                label="Last Name"
                placeholder="Enter your last name"
                value={lastName}
                onChange={(v) => {
                  setLastName(v);
                  patchDraft({ step1: { lastName: v } });
                  if (touched.lastName) setErrors((prev) => ({ ...prev, lastName: getErrors().lastName }));
                }}
                onBlur={() => touchField("lastName")}
                error={touched.lastName ? errors.lastName : undefined}
              />

              <div className="space-y-1">
                <label className={authForm.label}>Email Address</label>
                <input
                  type="email"
                  value={verifiedEmail}
                  readOnly={isEmailLocked}
                  onChange={(e) => {
                    setVerifiedEmail(e.target.value);
                    if (touched.email) setErrors((prev) => ({ ...prev, email: getErrors().email }));
                  }}
                  onBlur={() => touchField("email")}
                  placeholder="Enter your email address"
                  className={`${inputClass(!!(touched.email && errors.email), undefined, true)} ${isEmailLocked ? "cursor-not-allowed" : ""}`}
                />
                <p className={authForm.hint}>
                  {isEmailLocked ? "Verified from your sign-in" : "Required to continue"}
                </p>
                {touched.email && errors.email && (
                  <p className="ml-1 flex items-center gap-1.5 text-xs font-medium text-[#9A3412] dark:text-[#FB923C]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.email}
                  </p>
                )}
              </div>

              <DOBPicker
                value={dob}
                onChange={(v) => {
                  setDob(v);
                  patchDraft({ step1: { dob: v } });
                  if (touched.dob) setErrors((prev) => ({ ...prev, dob: validateDOB(v) }));
                }}
                error={errors.dob}
                touched={!!touched.dob}
              />

              <div className="space-y-1">
                <label className={authForm.label}>Gender</label>
                <CustomSelect
                  value={gender}
                  placeholder="Select your gender"
                  options={GENDER_OPTIONS}
                  onChange={(val) => {
                    setGender(val);
                    patchDraft({ step1: { gender: val } });
                    if (touched.gender)
                      setErrors((prev) => ({
                        ...prev,
                        gender: val ? "" : "Please select your gender",
                      }));
                  }}
                  onBlur={() => touchField("gender")}
                  hasError={!!(touched.gender && errors.gender)}
                  size="default"
                  align="left"
                  ariaLabel="Gender"
                />
                {touched.gender && errors.gender && (
                  <p className="ml-1 flex items-center gap-1.5 text-xs font-medium text-[#9A3412] dark:text-[#FB923C]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {errors.gender}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className={authForm.setupFooter}>
            {!isFormValid && Object.values(touched).some(Boolean) && (
              <p className="mb-2 text-center text-[10px] font-semibold text-[#9A3412] dark:text-[#FB923C] md:text-[11px]">
                Please fill in all required fields correctly.
              </p>
            )}
            {submitError && (
              <p className="mb-2 text-center text-[10px] font-semibold text-[#9A3412] dark:text-[#FB923C] md:text-[11px]">
                {submitError}
              </p>
            )}
           
            <button
              type="button"
              onClick={handleNext}
              disabled={isSubmitting}
              className={authForm.btnSetupNext}
            >
              {isSubmitting ? "Saving…" : "Next"}
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </button>
            <div className="mt-3 flex flex-col items-center justify-center gap-1.5 text-center">
              <button
                type="button"
                onClick={handleSignOutAndExit}
                disabled={isSubmitting}
                className="text-xs font-semibold text-text-secondary hover:text-[#9A3412] dark:hover:text-[#FB923C] transition-colors"
              >
                Want to use a different account? <span className="underline">Log out &amp; start over</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
