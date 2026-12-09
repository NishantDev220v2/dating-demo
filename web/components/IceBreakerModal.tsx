"use client";

import { Gamepad2, X } from "lucide-react";

type IceBreakerModalProps = {
  onClose: () => void;
  onStartGame: () => void;
  dismissing?: boolean;
};

export default function IceBreakerModal({
  onClose,
  onStartGame,
  dismissing = false,
}: IceBreakerModalProps) {
  return (
    <div
      className="relative w-full max-w-sm rounded-[28px] border border-border bg-surface p-6 shadow-[0_24px_60px_-16px_rgba(34,24,20,0.3)]"
      role="dialog"
      aria-labelledby="icebreaker-modal-title"
    >
      <button
        type="button"
        onClick={onClose}
        disabled={dismissing}
        className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-outline/70 bg-surface-alt text-text-secondary transition-colors hover:bg-primary-rose/10 hover:text-primary-rose disabled:opacity-50"
        aria-label="Close"
      >
        <X size={18} />
      </button>

      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary-rose/20 bg-primary-rose/10 text-primary-rose">
        <Gamepad2 size={24} />
      </div>

      <h2
        id="icebreaker-modal-title"
        className="font-display text-2xl font-semibold tracking-tight text-text-primary pr-8"
      >
        Ice Breaker Game
      </h2>
      <p className="mt-2 text-sm font-medium leading-relaxed text-text-secondary">
        Play an icebreaker game to know your match better!
      </p>

      <button
        type="button"
        onClick={onStartGame}
        disabled={dismissing}
        className="mt-6 w-full rounded-full bg-brand-gradient py-3.5 text-sm font-bold text-[#FFFDF9] shadow-[0_10px_24px_-6px_rgba(194,89,63,0.4)] transition-all hover:opacity-95 active:scale-[0.98] disabled:opacity-50"
      >
        Start Game
      </button>
    </div>
  );
}
