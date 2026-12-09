"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

export interface CustomSelectOption {
  value: string;
  label: string;
}

export interface CustomSelectProps {
  value: string;
  placeholder: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  onBlur?: () => void;
  hasError?: boolean;
  size?: "default" | "sm";
  align?: "left" | "center" | "right";
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function CustomSelect({
  value,
  placeholder,
  options,
  onChange,
  onBlur,
  hasError = false,
  size = "default",
  align = "left",
  ariaLabel,
  disabled = false,
  className = "",
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const selectedItemRef = useRef<HTMLButtonElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        onBlur?.();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        onBlur?.();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onBlur]);

  useEffect(() => {
    if (isOpen && selectedItemRef.current) {
      selectedItemRef.current.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen]);

  const handleSelect = (val: string) => {
    onChange(val);
    setIsOpen(false);
    onBlur?.();
  };

  const isSm = size === "sm";

  const triggerStyles = isSm
    ? `h-10 md:h-11 w-full rounded-xl md:rounded-2xl px-2.5 md:px-3 text-xs md:text-sm font-semibold flex items-center justify-between border transition-all ${
        hasError
          ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915] text-[#9A3412] dark:text-[#FB923C] focus:ring-2 focus:ring-[#9A3412]/15"
          : isOpen
          ? "border-primary-rose/60 bg-surface ring-2 ring-primary-rose/15 text-text-primary"
          : "border-outline bg-surface/85 dark:bg-surface/75 hover:bg-surface text-text-primary"
      }`
    : `h-[46px] md:h-[52px] w-full rounded-full px-4 md:px-5 text-sm font-medium flex items-center justify-between border transition-all ${
        hasError
          ? "border-[#9A3412] bg-[#FCF0EC] dark:bg-[#2E1915] text-[#9A3412] dark:text-[#FB923C] focus:ring-4 focus:ring-[#9A3412]/12"
          : isOpen
          ? "border-primary-rose/55 bg-surface ring-4 ring-primary-rose/10 text-text-primary"
          : "border-outline bg-surface/85 dark:bg-surface/75 hover:bg-surface text-text-primary"
      }`;

  const alignClass =
    align === "right"
      ? "right-0"
      : align === "center"
      ? "left-1/2 -translate-x-1/2"
      : "left-0";

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${isOpen ? "z-40" : "z-10"} ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel || placeholder}
        className={`${triggerStyles} ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
      >
        <span
          className={`truncate ${
            !selectedOption ? "text-text-secondary/60 font-normal" : "text-text-primary"
          }`}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
            isOpen ? "rotate-180 text-primary-rose" : "text-text-secondary"
          }`}
        />
      </button>

      {isOpen && (
        <div
          ref={listRef}
          role="listbox"
          aria-label={ariaLabel || placeholder}
          className={`absolute top-[calc(100%+6px)] ${alignClass} z-50 min-w-full max-h-48 md:max-h-56 w-max max-w-[calc(100vw-32px)] overflow-y-auto thin-scrollbar rounded-2xl border border-outline bg-surface p-1.5 shadow-[0_20px_48px_-14px_rgba(34,24,20,0.22)] backdrop-blur-xl animate-in fade-in-0 zoom-in-95 duration-100`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                ref={isSelected ? selectedItemRef : null}
                onClick={() => handleSelect(opt.value)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs md:text-sm transition-colors ${
                  isSelected
                    ? "bg-primary-rose/12 font-bold text-primary-rose"
                    : "font-medium text-text-primary hover:bg-surface-alt dark:hover:bg-white/10"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary-rose stroke-[2.5]" />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
