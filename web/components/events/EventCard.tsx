import Image from "next/image";
import Link from "next/link";
import { Calendar, ExternalLink, MapPin, Users } from "lucide-react";
import type { EverBondEvent, EventParticipationStatus } from "@/lib/events/types";
import {
  formatEventDate,
  formatEventTime,
} from "@/lib/events/filters";

type Props = {
  event: EverBondEvent;
  status?: EventParticipationStatus | null;
};

export default function EventCard({ event, status }: Props) {
  return (
    <Link
      href={`/events/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-[20px] border border-outline bg-surface shadow-[0_8px_24px_-12px_rgba(34,24,20,0.12)] transition-all duration-300 hover:-translate-y-1 hover:border-primary-rose/35 hover:shadow-[0_20px_42px_-14px_rgba(34,24,20,0.22)]"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        {event.coverImage ? (
          <Image
            src={event.coverImage}
            alt={event.name}
            fill
            unoptimized
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-primary-rose/25 to-secondary-coral/25" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#14100E]/82 via-[#14100E]/15 to-transparent" />
        <span className="absolute left-3 top-3 rounded-full border border-[#FBF8F3]/25 bg-[#14100E]/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFFDF9] backdrop-blur-md">
          {event.category}
        </span>
        {status && status !== "not_interested" && (
          <span className="absolute right-3 top-3 rounded-full bg-primary-rose px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#FFFDF9] shadow-md">
            {status === "going" ? "Going" : "Interested"}
          </span>
        )}
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="line-clamp-2 font-display text-lg font-semibold leading-tight text-[#FFFDF9]">
            {event.name}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
          <Calendar size={14} className="shrink-0 text-primary-rose" />
          <span>
            {formatEventDate(event.startsAt)} · {formatEventTime(event.startsAt)}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
          <MapPin size={14} className="shrink-0 text-primary-rose" />
          <span className="truncate">
            {event.location} · {event.distanceMiles} mi
          </span>
        </div>
        {event.eventLink ? (
          <div className="flex items-center gap-2 text-xs font-semibold text-primary-rose">
            <ExternalLink size={14} className="shrink-0" />
            <span className="truncate">Tickets / event page</span>
          </div>
        ) : null}
        <div className="mt-auto flex items-center justify-between pt-2 text-[10px] font-black uppercase tracking-wider text-text-secondary">
          <span className="inline-flex items-center gap-1">
            <Users size={12} />
            {event.goingCount} going
          </span>
          <span>{event.interestedCount} interested</span>
        </div>
      </div>
    </Link>
  );
}
