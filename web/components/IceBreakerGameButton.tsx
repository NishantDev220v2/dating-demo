"use client";

import { Gamepad2 } from "lucide-react";
import { useIceBreakerOptional } from "@/components/IceBreakerProvider";

type IceBreakerGameButtonProps = {
  className?: string;
};

export default function IceBreakerGameButton({
  className = "flex h-9 w-9 items-center justify-center rounded-xl border border-outline/80 bg-surface/80 text-primary-rose shadow-2xs transition-all hover:border-primary-rose/40 hover:bg-surface hover:scale-105 md:border-outline/80 md:bg-surface/80",
}: IceBreakerGameButtonProps) {
  const iceBreaker = useIceBreakerOptional();

  if (!iceBreaker?.showGameIcon) return null;

  return (
    <button
      type="button"
      onClick={iceBreaker.openGame}
      className={className}
      aria-label="Ice breaker game"
      title="Ice breaker game"
    >
      <Gamepad2 size={20} className="md:h-[18px] md:w-[18px]" />
    </button>
  );
}
