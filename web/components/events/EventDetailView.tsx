"use client";

import Image from "next/image";
import Link from "next/link";
import {
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ExternalLink,
  MapPin,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { authForm } from "@/lib/auth-form-styles";
import {
  formatEventDate,
  formatEventDateTime,
  formatEventTime,
} from "@/lib/events/filters";
import type { EverBondEvent, EventAttendee, EventParticipationStatus } from "@/lib/events/types";

type Props = {
  event: EverBondEvent;
  displayStatus: EventParticipationStatus | null;
  attendeePreview: EventAttendee[];
  canViewMatches: boolean;
  onBack: () => void;
  onStatus: (status: "interested" | "going") => void;
};

function mapsUrl(event: EverBondEvent): string {
  const query = encodeURIComponent(
    `${event.location}, ${event.city}, ${event.state}`,
  );
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export default function EventDetailView({
  event,
  displayStatus,
  attendeePreview,
  canViewMatches,
  onBack,
  onStatus,
}: Props) {
  const extraAttendees = Math.max(
    0,
    event.goingCount - attendeePreview.length,
  );

  return (
    <div className="w-full min-w-0 space-y-4 pb-28 md:space-y-5 md:pb-8">
      {/* Header */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          className={authForm.backBtn}
          aria-label="Back to events"
        >
          <ChevronLeft size={18} />
        </button>
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary-rose">
          Event details
        </p>
      </div>

      {/* Hero: Image + Primary Info */}
      <div className="grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:gap-8">
        {/* Cover Image */}
        <div className="relative aspect-[16/9] w-full min-w-0 overflow-hidden rounded-3xl border border-outline/80 bg-surface-dim shadow-[0_14px_34px_-14px_rgba(34,24,20,0.18)] sm:aspect-[4/3] md:aspect-auto md:h-full md:min-h-[360px]">
          {event.coverImage ? (
            <Image
              src={event.coverImage}
              alt={event.name}
              fill
              priority
              unoptimized
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary-rose/25 to-secondary-coral/25" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#14100E]/75 via-transparent to-transparent" />
          <span className="absolute left-3 top-3 rounded-full border border-[#FBF8F3]/25 bg-[#14100E]/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFFDF9] backdrop-blur-sm">
            {event.category}
          </span>
          {displayStatus && displayStatus !== "not_interested" ? (
            <span className="absolute right-3 top-3 rounded-full bg-primary-rose px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFFDF9] shadow-sm">
              {displayStatus === "going" ? "Going" : "Interested"}
            </span>
          ) : null}
          <div className="absolute bottom-0 left-0 right-0 flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#14100E]/60 px-3 py-2 text-[11px] font-semibold text-[#FFFDF9] backdrop-blur-sm">
            <span className="inline-flex items-center gap-1">
              <Calendar size={12} />
              {formatEventDate(event.startsAt)}
            </span>
            <span>{formatEventTime(event.startsAt)}</span>
            <span className="inline-flex items-center gap-1 sm:ml-auto">
              <Users size={12} />
              {event.goingCount} going
            </span>
          </div>
        </div>

        {/* Right Info Column on Desktop / Bottom on Mobile */}
        <div className="flex w-full min-w-0 flex-col justify-center">
          {/* Title & Event Match Header */}
          <div className="flex w-full min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 flex-1">
              <h1 className="break-words font-display text-2xl font-semibold leading-tight text-text-primary sm:text-3xl md:text-[2.1rem]">
                {event.name}
              </h1>
              <p className="mt-1 break-words text-xs font-medium text-text-secondary sm:text-sm">
                {formatEventDateTime(event.startsAt)} · {event.city}, {event.state}
              </p>
            </div>

            {/* Event Match Button */}
            <div className="w-full shrink-0 sm:w-auto">
              {canViewMatches ? (
                <Link
                  href={`/events/${event.id}/matches`}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-gradient px-5 py-2.5 text-sm font-bold text-[#FFFDF9] shadow-md shadow-primary-rose/25 transition-all hover:scale-105 hover:shadow-lg hover:shadow-primary-rose/35 active:scale-95 sm:w-auto"
                >
                  <Sparkles size={16} className="shrink-0 text-[#FBF8F3]" />
                  <span className="truncate">Event Match</span>
                  <span className="shrink-0 text-[#FFFDF9]/85">→</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => onStatus("interested")}
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-primary-rose/40 bg-primary-rose/10 px-4 py-2.5 text-xs font-bold text-primary-rose transition hover:bg-primary-rose/15 active:scale-95 sm:w-auto"
                  title="Mark Interested or Going to unlock Event Match"
                >
                  <Sparkles size={15} className="shrink-0 text-primary-rose" />
                  <span>Event Match</span>
                  <span className="text-[10px] text-text-secondary">· Unlock</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Status Action Buttons */}
          <div className="mt-3.5 flex w-full min-w-0 flex-col gap-2">
            <div className="grid w-full min-w-0 grid-cols-2 gap-2 sm:flex sm:gap-3">
              <button
                type="button"
                onClick={() => onStatus("interested")}
                className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition shadow-xs sm:rounded-full sm:px-4 sm:text-sm ${
                  displayStatus === "interested"
                    ? "border-2 border-primary-rose bg-primary-rose/10 text-primary-rose"
                    : "border border-outline/80 bg-surface text-text-primary hover:border-primary-rose/35 hover:text-primary-rose"
                }`}
              >
                <Star
                  size={16}
                  className={`shrink-0 ${displayStatus === "interested" ? "fill-primary-rose" : ""}`}
                />
                <span className="truncate">Interested</span>
              </button>
              <button
                type="button"
                onClick={() => onStatus("going")}
                className={`inline-flex min-w-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition shadow-xs sm:rounded-full sm:px-4 sm:text-sm ${
                  displayStatus === "going"
                    ? "border-2 border-primary-rose bg-primary-rose/10 text-primary-rose"
                    : "border border-outline/80 bg-surface text-text-primary hover:border-primary-rose/35 hover:text-primary-rose"
                }`}
              >
                <Check size={16} strokeWidth={2.5} className="shrink-0" />
                <span className="truncate">Going</span>
              </button>
            </div>
            {!canViewMatches ? (
              <p className="text-[11px] text-text-secondary">
                Mark Interested or Going to unlock Event Match and connect with attendees.
              </p>
            ) : null}
          </div>

          {/* Details Card */}
          <div className="mt-4 w-full min-w-0 divide-y divide-outline/50 rounded-2xl border border-outline/60 bg-surface/70 shadow-xs backdrop-blur-sm overflow-hidden">
            {/* Location */}
            <div className="flex items-start justify-between gap-3 p-3.5">
              <div className="flex min-w-0 items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-primary-rose" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
                    Location
                  </p>
                  <p className="mt-0.5 break-words text-xs font-semibold text-text-primary">
                    {event.location}
                  </p>
                  <p className="break-words text-[11px] text-text-secondary">
                    {event.city}, {event.state}
                    {event.distanceMiles > 0 ? ` · ${event.distanceMiles} mi` : ""}
                  </p>
                </div>
              </div>
              <a
                href={mapsUrl(event)}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 rounded-lg border border-outline bg-surface px-2.5 py-1.5 text-[10px] font-bold text-text-primary transition hover:border-primary-rose/30 hover:text-primary-rose"
              >
                View map
              </a>
            </div>

            {/* Event Link if available */}
            {event.eventLink ? (
              <div className="flex items-start justify-between gap-3 p-3.5">
                <div className="flex min-w-0 items-start gap-2.5">
                  <ExternalLink
                    size={16}
                    className="mt-0.5 shrink-0 text-primary-rose"
                  />
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
                      Event link
                    </p>
                    <p className="mt-0.5 truncate text-xs font-semibold text-text-primary">
                      {event.eventLink}
                    </p>
                    <p className="text-[11px] text-text-secondary">
                      Tickets &amp; more details
                    </p>
                  </div>
                </div>
                <a
                  href={event.eventLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-primary-rose/30 bg-primary-rose/10 px-2.5 py-1.5 text-[10px] font-bold text-primary-rose transition hover:bg-primary-rose/15"
                >
                  Open link
                  <ExternalLink size={11} />
                </a>
              </div>
            ) : null}

            {/* Organizer */}
            <div className="flex items-start gap-2.5 p-3.5">
              <Building2 size={16} className="mt-0.5 shrink-0 text-primary-rose" />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
                  Organizer
                </p>
                <p className="mt-0.5 break-words text-xs font-semibold text-text-primary">
                  {event.location.split("|")[0]?.trim() || event.city}
                </p>
                <p className="break-words text-[11px] text-text-secondary">
                  {event.city}, {event.state}
                </p>
              </div>
            </div>

            {/* Attendance */}
            <div className="flex items-center justify-between gap-3 p-3.5">
              <div className="flex min-w-0 items-start gap-2.5">
                <Users size={16} className="mt-0.5 shrink-0 text-primary-rose" />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-text-secondary">
                    Attendance
                  </p>
                  <p className="mt-0.5 break-words text-xs font-semibold text-text-primary">
                    {event.goingCount} going · {event.interestedCount} interested
                  </p>
                </div>
              </div>
              {attendeePreview.length > 0 ? (
                <div className="flex shrink-0 items-center">
                  <div className="flex -space-x-2">
                    {attendeePreview.slice(0, 3).map((attendee) => (
                      <div
                        key={attendee.id}
                        className="relative h-7 w-7 overflow-hidden rounded-full border-2 border-white bg-surface-dim shadow-xs"
                      >
                        {attendee.image ? (
                          <Image
                            src={attendee.image}
                            alt={attendee.firstName}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[9px] font-bold text-text-secondary">
                            {attendee.firstName.charAt(0)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                  {extraAttendees > 0 ? (
                    <span className="ml-1.5 text-[10px] font-bold text-text-secondary">
                      +{extraAttendees}
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
