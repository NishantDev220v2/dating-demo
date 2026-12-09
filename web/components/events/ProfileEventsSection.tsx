"use client";

import Link from "next/link";
import Image from "next/image";
import { CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";
import { fetchUserProfileEvents } from "@/lib/api/events";
import { formatEventDate } from "@/lib/events/filters";
import type { EverBondEvent } from "@/lib/events/types";

type Props = {
  userId: string;
  title?: string;
  showPast?: boolean;
};

function EventRow({ event }: { event: EverBondEvent }) {
  return (
    <Link
      href={`/events/${event.id}`}
      className="flex items-center gap-3 rounded-2xl border border-outline/80 bg-surface p-3 transition hover:border-primary-rose/30 hover:bg-primary-rose/5"
    >
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-surface-dim">
        {event.coverImage ? (
          <Image src={event.coverImage} alt="" fill unoptimized className="object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-primary-rose/10 text-primary-rose">
            <CalendarDays size={18} />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-text-primary">{event.name}</p>
        <p className="text-xs font-medium text-text-secondary">
          {formatEventDate(event.startsAt)} · {event.city}
        </p>
      </div>
    </Link>
  );
}

export default function ProfileEventsSection({
  userId,
  title = "Events",
  showPast = false,
}: Props) {
  const [upcoming, setUpcoming] = useState<EverBondEvent[]>([]);
  const [past, setPast] = useState<EverBondEvent[]>([]);
  const [hidden, setHidden] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetchUserProfileEvents(userId);
        if (cancelled) return;
        setUpcoming(res.upcoming);
        setPast(res.past);
        setHidden(Boolean(res.hidden));
      } catch {
        if (!cancelled) {
          setUpcoming([]);
          setPast([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="rounded-[24px] border border-outline/80 bg-surface p-4">
        <p className="text-sm text-text-secondary">Loading events…</p>
      </div>
    );
  }

  if (hidden) {
    return (
      <div className="rounded-[24px] border border-dashed border-outline bg-surface-dim/40 p-4 text-center">
        <p className="text-sm font-medium text-text-secondary">
          Event activity is private
        </p>
      </div>
    );
  }

  if (!upcoming.length && (!showPast || !past.length)) {
    return null;
  }

  return (
    <div className="rounded-[24px] border border-outline/80 bg-surface p-4 sm:p-5 shadow-sm">
      <h3 className="mb-3 font-display text-lg font-semibold tracking-tight text-text-primary">
        {title}
      </h3>
      <div className="space-y-2">
        {upcoming.map((event) => (
          <EventRow key={event.id} event={event} />
        ))}
      </div>
      {showPast && past.length > 0 ? (
        <div className="mt-4 border-t border-outline/50 pt-4">
          <p className="mb-2 text-[10px] font-black uppercase tracking-wider text-text-secondary">
            Past events
          </p>
          <div className="space-y-2">
            {past.slice(0, 3).map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
