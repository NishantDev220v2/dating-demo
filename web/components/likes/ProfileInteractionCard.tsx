"use client";

import { Heart, Lock, MapPin, Sparkles, X } from "lucide-react";
import ProfileCardPhoto from "@/components/profile/ProfileCardPhoto";

export type ProfileInteractionCardProps = {
  name: string;
  age: number;
  location: string;
  match: number;
  image: string;
  tag?: string;
  /** Extra context line, e.g. "Liked you at Summer Concert" */
  contextLabel?: string;
  onReject?: () => void;
  onHeart?: () => void;
  heartFilled?: boolean;
  heartAriaLabel?: string;
  isLocked?: boolean;
  onUnlock?: () => void;
};

function formatTagLabel(tag: string): string {
  return tag
    .toLowerCase()
    .split(/[\s_-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function ProfileInteractionCard({
  name,
  age,
  location,
  match,
  image,
  tag,
  contextLabel,
  onReject,
  onHeart,
  heartFilled = false,
  heartAriaLabel = "Like",
  isLocked = false,
  onUnlock,
}: ProfileInteractionCardProps) {
  if (isLocked) {
    return (
      <div className="group relative flex aspect-[3/4] flex-col overflow-hidden rounded-[24px] border border-outline bg-surface shadow-[0_14px_34px_-14px_rgba(34,24,20,0.2)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_48px_-16px_rgba(34,24,20,0.28)]">
        <div className="relative h-full w-full overflow-hidden bg-[#181310]">
          <ProfileCardPhoto
            src={image}
            alt="Locked Profile"
            unoptimized={image.startsWith("http")}
            className="h-full w-full filter blur-xl scale-125 opacity-35"
            imageClassName="object-cover object-top"
          />
          <div className="absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-5 text-center bg-gradient-to-t from-[#14100E]/92 via-[#14100E]/50 to-[#14100E]/20">
            <div className="flex w-full justify-end">
              <span className="rounded-full bg-secondary-coral/20 border border-secondary-coral/40 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FBA92A]">
                VIP
              </span>
            </div>

            <div className="flex flex-col items-center my-auto">
              <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-gradient text-[#FFFDF9] shadow-lg shadow-primary-rose/35">
                <Lock size={18} strokeWidth={2.4} />
              </div>
              <span className="rounded-full bg-[#FBF8F3]/18 border border-[#FBF8F3]/25 px-3 py-0.5 text-xs font-semibold text-[#FFFDF9] backdrop-blur-md">
                Someone likes you!
              </span>
              <p className="mt-2 max-w-[190px] text-xs font-medium text-[#F5EFE6]/82 leading-snug">
                Upgrade to Premium to reveal who has a crush on you
              </p>
            </div>

            <button
              type="button"
              onClick={onUnlock}
              className="flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-gradient py-2.5 text-xs font-bold text-[#FFFDF9] shadow-md shadow-primary-rose/30 transition active:scale-95 hover:opacity-95"
            >
              <Sparkles size={14} className="fill-[#FFFDF9]" />
              <span>Unlock Crush</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayName = age > 0 ? `${name}, ${age}` : name;
  const tagLabel = tag ? formatTagLabel(tag) : undefined;
  const badgeLabel = contextLabel ?? tagLabel;

  return (
    <div className="group relative aspect-[3/4] overflow-hidden rounded-[24px] border border-outline bg-surface shadow-[0_14px_34px_-14px_rgba(34,24,20,0.2)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_48px_-16px_rgba(34,24,20,0.28)]">
      <ProfileCardPhoto
        src={image}
        alt={name}
        unoptimized={image.startsWith("http")}
        className="h-full w-full aspect-[3/4]"
        imageClassName="object-cover object-top"
      >
        {/* Top Badges */}
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-2.5 sm:p-3 pointer-events-none">
          {badgeLabel ? (
            <span className="inline-flex max-w-[calc(100%-65px)] truncate rounded-full border border-[#FBF8F3]/25 bg-[#14100E]/55 px-2.5 py-0.5 text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-[#FFFDF9] backdrop-blur-md shadow-sm">
              {badgeLabel}
            </span>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-1 rounded-full border border-[#FBF8F3]/25 bg-[#14100E]/55 px-2 py-0.5 text-[10px] font-bold text-[#FFFDF9] shadow-sm backdrop-blur-md">
            <Heart size={10} className="fill-secondary-coral text-secondary-coral" strokeWidth={2.5} />
            <span>{match}%</span>
          </div>
        </div>

        {/* Bottom Floating Info & Action Overlay */}
        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col justify-end bg-gradient-to-t from-[#14100E]/95 via-[#14100E]/55 to-transparent p-3 sm:p-3.5 pt-14">
          <div className="flex items-end justify-between gap-1.5 sm:gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="truncate font-display text-base sm:text-[1.125rem] font-semibold tracking-tight text-[#FFFDF9] drop-shadow-sm">
                {displayName}
              </h3>
              <div className="mt-0.5 flex items-center gap-1 text-[#F5EFE6]/82">
                <MapPin size={10} className="shrink-0 text-secondary-coral" />
                <span className="truncate text-[11px] sm:text-xs font-medium">{location}</span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
              {onReject && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReject();
                  }}
                  className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-[#FBF8F3]/25 bg-[#14100E]/50 text-[#FBF8F3]/90 shadow-md backdrop-blur-md transition-all hover:scale-105 hover:border-[#E07A5F] hover:bg-[#9A3412]/40 hover:text-[#FFFDF9] active:scale-95"
                  aria-label="Pass"
                >
                  <X size={15} strokeWidth={2.4} />
                </button>
              )}
              {heartFilled ? (
                <div
                  className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-brand-gradient text-[#FFFDF9] shadow-lg shadow-primary-rose/35"
                  aria-label={heartAriaLabel}
                >
                  <Heart size={15} className="fill-[#FFFDF9]" />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onHeart?.();
                  }}
                  className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-[#FBF8F3]/25 bg-[#14100E]/50 text-[#FFFDF9] shadow-md backdrop-blur-md transition-all hover:scale-105 hover:border-primary-rose hover:bg-primary-rose hover:text-[#FFFDF9] active:scale-95"
                  aria-label={heartAriaLabel}
                >
                  <Heart size={15} strokeWidth={2.4} />
                </button>
              )}
            </div>
          </div>
        </div>
      </ProfileCardPhoto>
    </div>
  );
}
