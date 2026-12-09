"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import PhoneInput, {
  isValidPhoneNumber,
  parsePhoneNumber,
  type Country,
  type Value,
} from "react-phone-number-input";
import flags from "react-phone-number-input/flags";
import "react-phone-number-input/style.css";

export const DEFAULT_PHONE_COUNTRY: Country = "US";

type PhoneNumberFieldProps = {
  id?: string;
  value?: Value;
  onChange: (value?: Value) => void;
  onBlur?: () => void;
  error?: boolean;
  success?: boolean;
  showStatusIcon?: boolean;
  defaultCountry?: Country;
};

export function validatePhoneValue(value?: Value): string {
  if (!value) return "Phone number is required";
  if (!isValidPhoneNumber(value)) {
    return "Please enter a valid phone number for the selected country";
  }
  return "";
}

export function parseInitialPhoneValue(
  raw: string | null,
  defaultCountry: Country = DEFAULT_PHONE_COUNTRY,
): Value | undefined {
  if (!raw) return undefined;

  const trimmed = decodeURIComponent(raw.replace(/\+/g, " ")).trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith("+") && isValidPhoneNumber(trimmed)) {
    return trimmed;
  }

  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return undefined;

  const withPlus = trimmed.startsWith("+") ? trimmed : `+${digits}`;
  if (isValidPhoneNumber(withPlus)) {
    return withPlus;
  }

  try {
    const parsed = parsePhoneNumber(digits, defaultCountry);
    return parsed?.number;
  } catch {
    return undefined;
  }
}

export default function PhoneNumberField({
  id = "phone-input",
  value,
  onChange,
  onBlur,
  error = false,
  success = false,
  showStatusIcon = true,
  defaultCountry = DEFAULT_PHONE_COUNTRY,
}: PhoneNumberFieldProps) {
  const stateClass = error
    ? "phone-number-field--error"
    : success
      ? "phone-number-field--success"
      : "";

  const showSuccessIcon = showStatusIcon && success && !!value;
  const showErrorIcon = showStatusIcon && error;

  return (
    <div className={`group relative phone-number-field ${stateClass}`}>
      {showSuccessIcon || showErrorIcon ? (
        <div className="pointer-events-none absolute inset-y-0 right-4 z-10 flex items-center md:right-5">
          {showSuccessIcon ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-500 md:h-5 md:w-5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-500 md:h-5 md:w-5" />
          )}
        </div>
      ) : null}

      <PhoneInput
        id={id}
        flags={flags}
        international
        defaultCountry={defaultCountry}
        countryCallingCodeEditable={false}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        smartCaret
        placeholder="+1 (555) 000-0000"
      />
    </div>
  );
}
