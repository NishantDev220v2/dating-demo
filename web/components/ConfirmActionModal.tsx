"use client";

import type { LucideIcon } from "lucide-react";
import { AlertTriangle, LogOut, X } from "lucide-react";

export type ConfirmActionVariant = "logout" | "delete";

type VariantConfig = {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  Icon: LucideIcon;
  iconClassName: string;
  iconWrapClassName: string;
  confirmClassName: string;
};

const VARIANTS: Record<ConfirmActionVariant, VariantConfig> = {
  logout: {
    title: "Leaving so soon?",
    message:
      "Logging out will disconnect you from your matches. Don't forget to come back soon!",
    confirmLabel: "Yes",
    cancelLabel: "Cancel",
    Icon: LogOut,
    iconClassName: "text-primary-rose",
    iconWrapClassName: "bg-primary-rose/10 border border-primary-rose/20",
    confirmClassName:
      "bg-brand-gradient text-[#FFFDF9] shadow-[0_10px_24px_-6px_rgba(194,89,63,0.4)] hover:opacity-95",
  },
  delete: {
    title: "Delete account?",
    message:
      "Deleting your account will permanently remove your profile, matches, and all data. This action cannot be undone.",
    confirmLabel: "Delete",
    cancelLabel: "Cancel",
    Icon: AlertTriangle,
    iconClassName: "text-[#9A3412]",
    iconWrapClassName: "bg-[#9A3412]/10 border border-[#9A3412]/20",
    confirmClassName:
      "bg-[#9A3412] text-[#FFFDF9] shadow-lg shadow-[#9A3412]/25 hover:bg-[#99301F]",
  },
};

type ConfirmActionModalProps = {
  open: boolean;
  variant: ConfirmActionVariant;
  loading?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: () => void;
};

export default function ConfirmActionModal({
  open,
  variant,
  loading = false,
  error,
  onClose,
  onConfirm,
}: ConfirmActionModalProps) {
  if (!open) return null;

  const config = VARIANTS[variant];
  const { Icon } = config;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-overlay backdrop-blur-md"
        aria-label="Close dialog"
        disabled={loading}
        onClick={onClose}
      />

      <div className="relative w-full max-w-md rounded-[28px] border border-border bg-surface shadow-[0_24px_60px_-16px_rgba(34,24,20,0.35)] animate-in zoom-in-95 duration-200 overflow-hidden">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="absolute right-4 top-4 z-10 h-10 w-10 rounded-full border border-outline/70 bg-surface-alt flex items-center justify-center text-text-muted hover:text-primary-rose transition-all disabled:opacity-50"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        <div className="px-8 pt-10 pb-8 text-center">
          <div
            className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl ${config.iconWrapClassName}`}
          >
            <Icon size={28} className={config.iconClassName} strokeWidth={2} />
          </div>

          <h2
            id="confirm-action-title"
            className="font-display text-2xl font-semibold text-text-primary tracking-tight"
          >
            {config.title}
          </h2>
          <p className="mt-3 text-sm text-text-secondary font-medium leading-relaxed">
            {config.message}
          </p>

          {error ? (
            <p className="mt-4 text-sm text-[#9A3412] font-medium">{error}</p>
          ) : null}

          <div className="mt-8 flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 rounded-full border border-border bg-surface-alt py-3 text-sm font-bold text-text-primary transition-colors hover:bg-surface disabled:opacity-50"
            >
              {config.cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`flex-1 rounded-full py-3 text-sm font-bold transition-all active:scale-[0.98] disabled:opacity-50 ${config.confirmClassName}`}
            >
              {loading ? "Please wait…" : config.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
