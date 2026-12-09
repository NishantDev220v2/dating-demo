"use client";

import { Heart, MapPin } from "lucide-react";
import ProfileCardPhoto from "@/components/profile/ProfileCardPhoto";
import type { EventAttendee } from "@/lib/events/types";
import { resolveMatchPercentage } from "@/lib/match-percentage";

type Props = {
  attendee: EventAttendee;
  liked?: boolean;
  liking?: boolean;
  onLike?: () => void;
};

function formatTag(tag: string): string {
  return tag
    .toLowerCase()
    .split(/[\s_-]+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export default function EventMatchCard({
  attendee,
  liked = false,
  liking = false,
  onLike,
}: Props) {
  const alreadyLiked = Boolean(attendee.connected) || liked;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-outline bg-surface shadow-[0_8px_22px_-12px_rgba(34,24,20,0.12)] transition-all duration-300 md:rounded-[18px] md:hover:-translate-y-0.5 md:hover:border-primary-rose/35 md:hover:shadow-[0_18px_36px_-14px_rgba(34,24,20,0.2)]">
      <ProfileCardPhoto
        src={attendee.image}
        alt={attendee.firstName}
        unoptimized
        className="aspect-[16/17] sm:aspect-[50/51] md:aspect-[35/34]"
      >
        <span
          className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-[#FFFDF9] shadow-sm md:left-3 md:top-3 md:px-2.5 md:py-1 md:text-[10px] ${
            attendee.status === "going"
              ? "bg-primary-rose"
              : "border border-[#FBF8F3]/25 bg-[#14100E]/55 backdrop-blur-md"
          }`}
        >
          {attendee.status === "going" ? "Going" : "Interested"}
        </span>
        <div className="absolute right-2 top-2 flex items-center gap-0.5 rounded-full border border-outline bg-surface/95 px-1.5 py-0.5 shadow-sm backdrop-blur-sm md:right-3 md:top-3 md:gap-1 md:px-2.5 md:py-1">
          <Heart size={10} className="text-primary-rose md:size-[11px]" strokeWidth={2.5} />
          <span className="text-[10px] font-bold text-text-primary md:text-[11px]">
            {resolveMatchPercentage(attendee)}%
          </span>
        </div>
      </ProfileCardPhoto>

      <div className="flex flex-col gap-2 p-3 md:gap-2 md:p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="min-w-0 truncate font-display text-base font-semibold leading-tight text-text-primary md:text-[16px]">
            {attendee.firstName}, {attendee.age}
          </h3>
          <div className="flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-text-secondary md:text-[10px]">
            <MapPin size={11} className="shrink-0 text-primary-rose md:size-[11px]" />
            <span className="whitespace-nowrap">{attendee.distanceMiles} mi</span>
          </div>
        </div>

        {attendee.mutualInterests.length > 0 ? (
          <div className="flex min-h-[18px] flex-wrap gap-1">
            {attendee.mutualInterests.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded bg-surface-dim px-1.5 py-px text-[9px] font-semibold leading-4 text-text-secondary md:text-[10px]"
              >
                {formatTag(tag)}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-1 flex items-center justify-end border-t border-outline/50 pt-2.5">
          {alreadyLiked ? (
            <div
              className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-gradient text-white shadow-md shadow-primary-rose/30"
              aria-label="Liked"
              title="Liked"
            >
              <Heart size={16} className="fill-white" />
            </div>
          ) : (
            <button
              type="button"
              onClick={onLike}
              disabled={liking || !onLike}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-outline bg-surface text-text-secondary shadow-sm transition hover:border-primary-rose/40 hover:text-primary-rose active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Like"
              title="Like"
            >
              <Heart size={16} className={liking ? "animate-pulse" : undefined} />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
