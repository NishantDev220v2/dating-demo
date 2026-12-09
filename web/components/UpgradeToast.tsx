"use client";

import React from "react";
import { toast } from "sonner";
import { ArrowRight, Heart, Sparkles, Star, X } from "lucide-react";

export type UpgradeToastProps = {
  t: string | number;
  type?: "like" | "favorite" | "general";
  title?: string;
  message?: string;
  onUpgrade: () => void;
};

export function UpgradeToast({
  t,
  type = "like",
  title,
  message,
  onUpgrade,
}: UpgradeToastProps) {
  const isFavorite = type === "favorite";
  const defaultTitle = isFavorite
    ? "Duple Match Premium"
    : type === "general"
      ? "Duple Match Premium"
      : "Daily Like Limit Reached";
  const defaultMessage = isFavorite
    ? "Upgrade to Duple Match Premium to unlock more exclusive features!"
    : type === "general"
      ? "Upgrade to Duple Match Premium to unlock unlimited access!"
      : "You've reached your free limit of 10 likes per day. Upgrade to Duple Match Premium for unlimited likes & instant connections!";

  return (
    <div className="relative flex w-full max-w-[420px] items-start gap-3.5 rounded-2xl border border-outline bg-surface/95 p-4 shadow-[0_20px_50px_-14px_rgba(34,24,20,0.22)] backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-300 font-sans dark:border-border dark:bg-surface/95 dark:shadow-[0_20px_50px_-10px_rgba(0,0,0,0.8)]">
      {/* Background glow accent */}
      <div className="pointer-events-none absolute -left-2 -top-2 h-16 w-16 rounded-full bg-secondary-coral/20 blur-xl" />

      {/* Gradient Icon Badge */}
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-gradient text-[#FFFDF9] shadow-md shadow-primary-rose/25">
        {isFavorite ? (
          <Star className="h-5 w-5 fill-[#FFFDF9] text-[#FFFDF9] drop-shadow-sm" />
        ) : type === "general" ? (
          <Sparkles className="h-5 w-5 fill-[#FFFDF9] text-[#FFFDF9] drop-shadow-sm" />
        ) : (
          <Heart className="h-5 w-5 fill-[#FFFDF9] text-[#FFFDF9] drop-shadow-sm" />
        )}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1 pr-4">
        <div className="flex items-center gap-1.5 flex-wrap">
          <h4 className="font-display text-sm font-semibold text-text-primary tracking-tight">
            {title || defaultTitle}
          </h4>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-secondary-coral/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9E5A14] dark:text-secondary-coral">
            <Sparkles className="h-2.5 w-2.5 text-[#9E5A14] dark:text-secondary-coral" /> Premium
          </span>
        </div>

        <p className="mt-1 text-xs leading-relaxed text-text-secondary font-normal">
          {message || defaultMessage}
        </p>

        {/* Actions */}
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              toast.dismiss(t);
              onUpgrade();
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-4 py-1.5 text-xs font-bold text-[#FFFDF9] shadow-md shadow-primary-rose/25 transition-all hover:scale-[1.02] hover:opacity-95 active:scale-95"
          >
            <span>Upgrade Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => toast.dismiss(t)}
            className="rounded-full px-2.5 py-1 text-xs font-semibold text-text-muted transition-colors hover:text-text-primary"
          >
            Maybe later
          </button>
        </div>
      </div>

      {/* Close button */}
      <button
        type="button"
        onClick={() => toast.dismiss(t)}
        className="absolute right-3 top-3 rounded-full p-1 text-text-muted transition-colors hover:bg-surface-alt hover:text-text-primary"
        aria-label="Close"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export type ToastUpgradePromptOptions = {
  type?: "like" | "favorite" | "general";
  title?: string;
  message?: string;
  onUpgrade: () => void;
};

export function toastUpgradePrompt({
  type = "like",
  title,
  message,
  onUpgrade,
}: ToastUpgradePromptOptions): void {
  toast.custom(
    (t) => (
      <UpgradeToast
        t={t}
        type={type}
        title={title}
        message={message}
        onUpgrade={onUpgrade}
      />
    ),
    {
      id: `upgrade-limit-${type}`,
      duration: 6500,
    },
  );
}

export default UpgradeToast;
