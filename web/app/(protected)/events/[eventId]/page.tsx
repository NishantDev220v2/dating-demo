"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import AppSidebar from "@/components/AppSidebar";
import EventDetailView from "@/components/events/EventDetailView";
import TopBar from "@/components/TopBar";
import { appShell } from "@/lib/app-shell";
import { fetchEventAttendees, fetchEventById } from "@/lib/api/events";
import { useEventParticipation } from "@/lib/events/participation";
import type { EverBondEvent, EventAttendee } from "@/lib/events/types";
import { toastError, toastSuccess } from "@/lib/toast";

export default function EventDetailPage() {
  const router = useRouter();
  const params = useParams();
  const eventId = typeof params.eventId === "string" ? params.eventId : "";

  const [event, setEvent] = useState<EverBondEvent | null>(null);
  const [attendeePreview, setAttendeePreview] = useState<EventAttendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const { hydrated, getStatus, setStatus } = useEventParticipation();
  const status = hydrated ? getStatus(eventId) : null;

  const loadEvent = useCallback(async () => {
    if (!eventId) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    try {
      const data = await fetchEventById(eventId);
      if (!data) {
        setNotFound(true);
        setEvent(null);
        setAttendeePreview([]);
      } else {
        setEvent(data);
        try {
          const attendees = await fetchEventAttendees(eventId, "going");
          setAttendeePreview(attendees.slice(0, 3));
        } catch {
          setAttendeePreview([]);
        }
      }
    } catch {
      setNotFound(true);
      setEvent(null);
      setAttendeePreview([]);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const displayStatus = status ?? event?.myStatus ?? null;
  const canViewMatches =
    displayStatus === "interested" || displayStatus === "going";

  const handleStatus = async (next: "interested" | "going") => {
    try {
      await setStatus(eventId, next);
      toastSuccess(next === "going" ? "You're going!" : "Marked as interested");
      const updated = await fetchEventById(eventId);
      if (updated) setEvent(updated);
    } catch {
      toastError("Could not update your status. Please try again.");
    }
  };

  if (loading || !hydrated) {
    return (
      <div className={appShell.page}>
        <div className={appShell.layout}>
          <AppSidebar />
          <main className={appShell.main}>
            <TopBar />
            <section className={`${appShell.scrollContent} py-16 text-center`}>
              <p className="text-sm text-text-secondary">Loading event…</p>
            </section>
          </main>
        </div>
      </div>
    );
  }

  if (notFound || !event) {
    return (
      <div className={appShell.page}>
        <div className={appShell.layout}>
          <AppSidebar />
          <main className={appShell.main}>
            <TopBar />
            <section className={`${appShell.scrollContent} py-16 text-center`}>
              <p className="text-lg font-bold text-text-primary">
                Event not found
              </p>
              <Link
                href="/events"
                className="mt-4 inline-block text-sm font-bold text-primary-rose"
              >
                Back to events
              </Link>
            </section>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className={appShell.page}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/8" />
        <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-secondary-coral/12 blur-3xl dark:bg-secondary-coral/8" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          <TopBar />

          <section className={appShell.scrollContent}>
            <div className={`${appShell.minimalContent} min-w-0 max-w-full`}>
              <EventDetailView
                event={event}
                displayStatus={displayStatus}
                attendeePreview={attendeePreview}
                canViewMatches={canViewMatches}
                onBack={() => router.push("/events")}
                onStatus={handleStatus}
              />
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
