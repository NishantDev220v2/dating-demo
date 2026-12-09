"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type OnboardingStepKey =
  | "basic-info"
  | "status"
  | "interest"
  | "looking"
  | "images"
  | "location";

type StepDef = {
  key: OnboardingStepKey;
  title: string;
  subtitle?: string;
};

const STEPS: StepDef[] = [
  {
    key: "basic-info",
    title: "Let's Start with a Quick Intro",
  },
  {
    key: "status",
    title: "What's your Status",
  },
  {
    key: "interest",
    title: "Who are you interested in seeing?",
  },
  {
    key: "looking",
    title: "What are you looking for?",
    subtitle: "All good if it changes; there's something for everyone",
  },
  {
    key: "images",
    title: "Add your Recent Pics",
  },
  {
    key: "location",
    title: "Location",
    subtitle: "Where are you based?",
  },
];

const STEP_INDEX = new Map<OnboardingStepKey, number>(
  STEPS.map((step, index) => [step.key, index]),
);

type Props = {
  step: OnboardingStepKey;
};

export const VALID_ONBOARDING_STEPS = STEPS.map((s) => s.key);

const statusOptions = [
  "Single",
  "Single with kid(s)",
  "Divorced",
  "Divorced with kid(s)",
  "Widowed",
  "Widowed with kid(s)",
  "Separated",
  "Separated with kid(s)",
];

const interestOptions = ["Non-binary", "Male", "Female", "Other"];

const lookingOptions = [
  { label: "Casual dating", emoji: "🤍" },
  { label: "Friendship", emoji: "😍" },
  { label: "Long-term relationship", emoji: "😊" },
  { label: "Marriage", emoji: "🎉" },
  { label: "Open relationship", emoji: "🫠" },
  { label: "Short-term fun", emoji: "😗" },
];

import { 
  User, 
  Check, 
  Plus,
  AlertCircle 
} from "lucide-react";

function IntroIcon() {
  return (
    <User className="h-7 w-7 text-primary-rose" strokeWidth={1.8} />
  );
}

export default function OnboardingStepScreen({ step }: Props) {
  const router = useRouter();
  const index = STEP_INDEX.get(step) ?? 0;
  const current = STEPS[index];
  const prev = index > 0 ? STEPS[index - 1] : null;
  const next = index < STEPS.length - 1 ? STEPS[index + 1] : null;
  const progress = Math.round(((index + 1) / STEPS.length) * 100);
  
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [emailValue, setEmailValue] = useState("ns717791@gmail.com");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState("");
  const [status, setStatus] = useState("");
  const [interest, setInterest] = useState("");
  const [looking, setLooking] = useState<string[]>([]);
  const [selectedPics, setSelectedPics] = useState<number[]>([]);
  const [city, setCity] = useState("");
  const [stateValue, setStateValue] = useState("");
  const [country, setCountry] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateDOB = (dateStr: string) => {
    // Basic format check DD-MM-YYYY
    if (!/^\d{2}-\d{2}-\d{4}$/.test(dateStr)) return false;
    const [d, m, y] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    if (isNaN(date.getTime())) return false;
    
    // Check age (at least 18)
    const today = new Date();
    let age = today.getFullYear() - y;
    const monthDiff = today.getMonth() - (m - 1);
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < d)) {
      age--;
    }
    return age >= 18;
  };

  const isCurrentStepValid = () => {
    if (step === "basic-info") {
      return (
        firstName.trim().length >= 2 &&
        lastName.trim().length >= 1 &&
        validateEmail(emailValue) &&
        validateDOB(dob) &&
        gender.trim() !== "" &&
        gender.trim() !== "Select Gender"
      );
    }
    if (step === "status") return Boolean(status);
    if (step === "interest") return Boolean(interest);
    if (step === "looking") return looking.length > 0;
    if (step === "images") return selectedPics.length > 0;
    if (step === "location") return city.trim().length >= 2 && stateValue.trim().length >= 2 && country.trim().length >= 2;
    return false;
  };

  const onNext = () => {
    const newErrors: Record<string, string> = {};
    
    if (step === "basic-info") {
      if (!firstName.trim()) {
        newErrors.firstName = "First name is required";
      } else if (firstName.trim().length < 2) {
        newErrors.firstName = "First name must be at least 2 characters";
      }

      if (!lastName.trim()) {
        newErrors.lastName = "Last name is required";
      }

      if (!emailValue.trim()) {
        newErrors.email = "Email address is required";
      } else if (!validateEmail(emailValue)) {
        newErrors.email = "Please enter a valid email address";
      }

      if (!dob.trim()) {
        newErrors.dob = "Date of birth is required";
      } else if (!/^\d{2}-\d{2}-\d{4}$/.test(dob)) {
        newErrors.dob = "Use format DD-MM-YYYY";
      } else if (!validateDOB(dob)) {
        newErrors.dob = "You must be at least 18 years old";
      }

      if (!gender || gender === "Select Gender") {
        newErrors.gender = "Please select your gender";
      }
    } else if (step === "status") {
      if (!status) newErrors.status = "Please select your marital status";
    } else if (step === "interest") {
      if (!interest) newErrors.interest = "Please select who you are interested in";
    } else if (step === "looking") {
      if (looking.length === 0) newErrors.looking = "Please select at least one option";
    } else if (step === "images") {
      if (selectedPics.length === 0) newErrors.images = "Please add at least one recent photo";
    } else if (step === "location") {
      if (!city.trim()) {
        newErrors.city = "City is required";
      } else if (city.trim().length < 2) {
        newErrors.city = "City name is too short";
      }

      if (!stateValue.trim()) {
        newErrors.state = "State is required";
      } else if (stateValue.trim().length < 2) {
        newErrors.state = "State name is too short";
      }

      if (!country.trim()) {
        newErrors.country = "Country is required";
      } else if (country.trim().length < 2) {
        newErrors.country = "Country name is too short";
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setErrors({});
    router.push(next ? `/onboarding/${next.key}` : "/");
  };

  const StepContent = () => {
    if (step === "basic-info") {
      return (
        <div className="space-y-4">
          <div>
            <input 
              value={firstName} 
              onChange={(e) => {
                setFirstName(e.target.value);
                if (errors.firstName) setErrors(prev => ({ ...prev, firstName: "" }));
              }} 
              className={`w-full rounded-full border px-4 py-3 text-sm text-text-primary outline-none transition-colors ${errors.firstName ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-outline bg-surface focus:border-primary-rose"}`}
              placeholder="First Name" 
            />
            {errors.firstName && <p className="mt-1 flex items-center gap-1 text-xs text-[#9A3412] dark:text-[#FB923C]"><AlertCircle className="h-3 w-3" /> {errors.firstName}</p>}
          </div>
          
          <div>
            <input 
              value={lastName} 
              onChange={(e) => {
                setLastName(e.target.value);
                if (errors.lastName) setErrors(prev => ({ ...prev, lastName: "" }));
              }} 
              className={`w-full rounded-full border px-4 py-3 text-sm text-text-primary outline-none transition-colors ${errors.lastName ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-outline bg-surface focus:border-primary-rose"}`}
              placeholder="Last Name" 
            />
            {errors.lastName && <p className="mt-1 flex items-center gap-1 text-xs text-[#9A3412] dark:text-[#FB923C]"><AlertCircle className="h-3 w-3" /> {errors.lastName}</p>}
          </div>

          <div>
            <input 
              value={emailValue} 
              onChange={(e) => {
                setEmailValue(e.target.value);
                if (errors.email) setErrors(prev => ({ ...prev, email: "" }));
              }} 
              className={`w-full rounded-full border px-4 py-3 text-sm text-text-primary outline-none transition-colors ${errors.email ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-outline bg-surface focus:border-primary-rose"}`}
              placeholder="Email"
            />
            {errors.email && <p className="mt-1 flex items-center gap-1 text-xs text-[#9A3412] dark:text-[#FB923C]"><AlertCircle className="h-3 w-3" /> {errors.email}</p>}
          </div>

          <div>
            <input 
              value={dob} 
              onChange={(e) => {
                setDob(e.target.value);
                if (errors.dob) setErrors(prev => ({ ...prev, dob: "" }));
              }} 
              className={`w-full rounded-full border px-4 py-3 text-sm text-text-primary outline-none transition-colors ${errors.dob ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-outline bg-surface focus:border-primary-rose"}`}
              placeholder="Date of Birth (DD-MM-YYYY)" 
            />
            {errors.dob && <p className="mt-1 flex items-center gap-1 text-xs text-[#9A3412] dark:text-[#FB923C]"><AlertCircle className="h-3 w-3" /> {errors.dob}</p>}
          </div>

          <div>
            <select 
              value={gender} 
              onChange={(e) => {
                setGender(e.target.value);
                if (errors.gender) setErrors(prev => ({ ...prev, gender: "" }));
              }} 
              className={`w-full rounded-full border px-4 py-3 text-sm outline-none transition-colors ${errors.gender ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-outline bg-surface focus:border-primary-rose"} ${!gender || gender === "Select Gender" ? "text-text-muted" : "text-text-primary"}`}
            >
              <option>Select Gender</option>
              <option>Male</option>
              <option>Female</option>
              <option>Non-binary</option>
            </select>
            {errors.gender && <p className="mt-1 flex items-center gap-1 text-xs text-[#9A3412] dark:text-[#FB923C]"><AlertCircle className="h-3 w-3" /> {errors.gender}</p>}
          </div>
        </div>
      );
    }

    if (step === "status") {
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            {statusOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setStatus(opt);
                  setErrors({});
                }}
                className={`rounded-2xl border px-2 py-3 text-xs font-medium transition-all ${status === opt ? "border-primary-rose bg-primary-rose text-[#FFFDF9]" : "border-outline bg-surface text-text-secondary hover:border-primary-rose/35"}`}
              >
                {opt}
              </button>
            ))}
          </div>
          {errors.status && <p className="mt-2 text-center text-xs text-[#9A3412] dark:text-[#FB923C]">{errors.status}</p>}
        </div>
      );
    }

    if (step === "interest") {
      return (
        <div className="space-y-4">
          <div className="space-y-3">
            {interestOptions.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setInterest(opt);
                  setErrors({});
                }}
                className={`w-full rounded-full border px-4 py-3 text-sm font-medium transition-all ${interest === opt ? "border-primary-rose bg-primary-rose text-[#FFFDF9]" : "border-primary-rose/60 bg-surface text-primary-rose hover:bg-primary-rose/8"}`}
              >
                {opt}
              </button>
            ))}
          </div>
          {errors.interest && <p className="mt-2 text-center text-xs text-[#9A3412] dark:text-[#FB923C]">{errors.interest}</p>}
        </div>
      );
    }

    if (step === "looking") {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {lookingOptions.map((opt) => {
              const active = looking.includes(opt.label);
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setLooking((prevState) =>
                      prevState.includes(opt.label)
                        ? prevState.filter((v) => v !== opt.label)
                        : [...prevState, opt.label],
                    );
                    setErrors({});
                  }
                  }
                  className={`min-h-[86px] rounded-2xl border px-2 py-2 text-center transition-all ${active ? "border-primary-rose bg-primary-rose text-[#FFFDF9]" : "border-outline bg-surface text-text-secondary hover:border-primary-rose/35"}`}
                >
                  <div className="text-2xl">{opt.emoji}</div>
                  <div className="mt-1 text-[11px] font-medium leading-tight">{opt.label}</div>
                </button>
              );
            })}
          </div>
          {errors.looking && <p className="mt-2 text-center text-xs text-[#9A3412] dark:text-[#FB923C]">{errors.looking}</p>}
        </div>
      );
    }

    if (step === "images") {
      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedPics((prevState) =>
                    prevState.includes(idx)
                      ? prevState.filter((v) => v !== idx)
                      : [...prevState, idx],
                  );
                  setErrors({});
                }}
                className={`flex aspect-square items-center justify-center rounded-2xl text-3xl font-bold transition-all ${
                  selectedPics.includes(idx)
                    ? "bg-primary-rose text-[#FFFDF9]"
                    : "bg-surface-dim text-text-secondary hover:bg-primary-rose/10"
                }`}
              >
                {selectedPics.includes(idx) ? <Check className="h-8 w-8" /> : <Plus className="h-8 w-8" />}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-secondary">
              <span className={`mr-2 inline-flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${selectedPics.length > 0 ? "border-primary-rose text-primary-rose" : "border-outline text-text-muted"}`}>
                {selectedPics.length}/6
              </span>
              Crushed it. Way to show up! 🔥
            </p>
          </div>
          {errors.images && <p className="mt-2 text-center text-xs text-[#9A3412] dark:text-[#FB923C]">{errors.images}</p>}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div>
          <input 
            value={city} 
            onChange={(e) => {
              setCity(e.target.value);
              if (errors.city) setErrors(prev => ({ ...prev, city: "" }));
            }} 
            className={`w-full rounded-full border px-4 py-3 text-sm text-text-primary outline-none transition-colors ${errors.city ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-outline bg-surface focus:border-primary-rose"}`}
            placeholder="Enter your city" 
          />
          {errors.city && <p className="mt-1 text-xs text-[#9A3412] dark:text-[#FB923C]">{errors.city}</p>}
        </div>

        <div>
          <input 
            value={stateValue} 
            onChange={(e) => {
              setStateValue(e.target.value);
              if (errors.state) setErrors(prev => ({ ...prev, state: "" }));
            }} 
            className={`w-full rounded-full border px-4 py-3 text-sm text-text-primary outline-none transition-colors ${errors.state ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-outline bg-surface focus:border-primary-rose"}`}
            placeholder="State" 
          />
          {errors.state && <p className="mt-1 text-xs text-[#9A3412] dark:text-[#FB923C]">{errors.state}</p>}
        </div>

        <div>
          <input 
            value={country} 
            onChange={(e) => {
              setCountry(e.target.value);
              if (errors.country) setErrors(prev => ({ ...prev, country: "" }));
            }} 
            className={`w-full rounded-full border px-4 py-3 text-sm text-text-primary outline-none transition-colors ${errors.country ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915]" : "border-outline bg-surface focus:border-primary-rose"}`}
            placeholder="Country" 
          />
          {errors.country && <p className="mt-1 text-xs text-[#9A3412] dark:text-[#FB923C]">{errors.country}</p>}
        </div>
      </div>
    );
  };

  return (
    <main className="min-h-dvh bg-page-bg text-text-primary lg:px-8 lg:py-10">
      <div className="mx-auto w-full max-w-md pb-8 lg:max-w-5xl lg:rounded-3xl lg:border lg:border-border lg:bg-surface lg:pb-0 lg:shadow-[0_24px_60px_-24px_rgba(34,24,20,0.22)]">
        <div className="h-1.5 bg-surface-alt">
          <div
            className="h-full bg-brand-gradient transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="px-5 pt-5 lg:grid lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.2fr)] lg:gap-8 lg:px-8 lg:pb-6 lg:pt-8">
          <div className="lg:rounded-2xl lg:border lg:border-border lg:bg-surface-alt/50 lg:p-6 lg:pt-7">
            <div className="mb-4">
              <IntroIcon />
            </div>

            <h1 className="font-display text-[40px] font-semibold leading-[1.08] tracking-tight text-text-primary lg:text-[48px]">
              {current.title}
            </h1>
            {current.subtitle ? (
              <p className="mt-3 max-w-[320px] text-[15px] leading-snug text-text-secondary lg:text-base">
                {current.subtitle}
              </p>
            ) : null}
            <p className="mt-6 hidden text-sm text-text-muted lg:block">
              Step {index + 1} of {STEPS.length}
            </p>
          </div>

          <div className="mt-6 lg:mt-0 lg:rounded-2xl lg:border lg:border-outline lg:bg-page-bg/60 lg:p-6">
            <StepContent />
          </div>
        </div>

        <div className="px-5 pt-8 lg:flex lg:items-center lg:justify-between lg:gap-6 lg:border-t lg:border-outline lg:px-8 lg:py-6">
          {!isCurrentStepValid() ? (
            <p className="mb-3 text-center text-sm font-medium text-[#9A3412] dark:text-[#FB923C] lg:mb-0 lg:text-left">
              Please complete all required fields correctly to continue.
            </p>
          ) : null}
          <div className="flex flex-col lg:ml-auto lg:flex-row-reverse lg:items-center lg:gap-4">
            <button
              type="button"
              onClick={onNext}
              disabled={!isCurrentStepValid()}
              className={`inline-flex w-full items-center justify-center rounded-full px-5 py-3.5 text-lg font-semibold text-[#FFFDF9] shadow-sm transition-all lg:w-[180px] ${
                isCurrentStepValid()
                  ? "bg-brand-gradient hover:opacity-95"
                  : "cursor-not-allowed bg-surface-alt text-text-muted opacity-80"
              }`}
            >
              Next
            </button>
            <div className="mt-3 text-center lg:mt-0">
              {prev ? (
                <Link href={`/onboarding/${prev.key}`} className="text-sm text-text-secondary hover:underline">
                  Back
                </Link>
              ) : (
                <Link href="/auth" className="text-sm text-text-secondary hover:underline">
                  Exit
                </Link>
              )}
            </div>
          </div>
          <div className="hidden lg:block lg:text-sm lg:text-text-muted">
            {progress}% complete
          </div>
        </div>
      </div>
    </main>
  );
}
