import React from "react";

export const LOGO_SRC = "/images/duple-mark.svg";
export const BRAND_NAME = "Duple Match";
export const BRAND_TAGLINE = "";

type AppLogoProps = {
  className?: string;
  /** Intrinsic size hint (kept for compatibility with existing callers). */
  baseSize?: number;
  priority?: boolean;
  /** "mark" renders only the interlocking emblem; "lockup" pairs emblem + serif wordmark. */
  variant?: "mark" | "lockup";
  /** Text contrast mode when used over dark/photo surfaces. */
  tone?: "auto" | "light" | "dark";
  /** Optional subtitle inside lockup. */
  subtitle?: string;
};

export function AmouraMarkSvg({
  className = "h-8 w-8",
  accentColor = "var(--primary-rose)",
  ochreColor = "var(--secondary-coral)",
}: {
  className?: string;
  accentColor?: string;
  ochreColor?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      data-accent={accentColor}
      data-ochre={ochreColor}
    >
      {/* Duple mark (demo rebrand) */}
      <circle cx="47" cy="47" r="47" fill="#FBA92A" />
      <path d="M107 0 H112 A88 93 0 0 1 200 93 H107 Z" fill="#F6871F" />
      <rect x="0" y="106" width="94" height="94" fill="#F6871F" />
      <path d="M107 106 H200 A88 94 0 0 1 112 200 H107 Z" fill="#F15922" />
    </svg>
  );
}

export default function AppLogo({
  className = "h-11 w-11",
  variant = "mark",
  tone = "auto",
  subtitle,
}: AppLogoProps) {
  const wordmarkToneClass =
    tone === "light"
      ? "text-[#FBF8F3]"
      : tone === "dark"
        ? "text-[#221814]"
        : "text-text-primary";

  const subtitleToneClass =
    tone === "light"
      ? "text-[#FBF8F3]/70"
      : tone === "dark"
        ? "text-[#6B5B51]"
        : "text-text-secondary";

  const accentColor = tone === "light" ? "#E07A5F" : "var(--primary-rose)";
  const ochreColor = tone === "light" ? "#FBA92A" : "var(--secondary-coral)";

  if (variant === "lockup") {
    return (
      <span
        className={`inline-flex items-center gap-2.5 select-none ${className}`}
        aria-label={BRAND_NAME}
      >
        <AmouraMarkSvg
          className="h-8 w-8 shrink-0"
          accentColor={accentColor}
          ochreColor={ochreColor}
        />
        <span className="flex flex-col leading-none">
          <span
            className={`font-display text-[1.4rem] font-semibold tracking-[-0.025em] ${wordmarkToneClass}`}
          >
            {BRAND_NAME}
          </span>
          {subtitle ? (
            <span
              className={`mt-0.5 text-[10px] font-medium uppercase tracking-[0.18em] ${subtitleToneClass}`}
            >
              {subtitle}
            </span>
          ) : null}
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center ${className}`}
      role="img"
      aria-label={BRAND_NAME}
    >
      <AmouraMarkSvg
        className="h-full w-full"
        accentColor={accentColor}
        ochreColor={ochreColor}
      />
    </span>
  );
}
