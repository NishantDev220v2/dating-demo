"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft } from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import TopBar from "@/components/TopBar";
import EventMatchCard from "@/components/events/EventMatchCard";
import { appShell } from "@/lib/app-shell";
import { authForm } from "@/lib/auth-form-styles";
import { fetchEventAttendees, fetchEventById } from "@/lib/api/events";
import { addInteraction } from "@/lib/api/discover";
import { useEventParticipation } from "@/lib/events/participation";
import type { EverBondEvent, EventAttendee } from "@/lib/events/types";
import { toastApiError, toastSuccess } from "@/lib/toast";

type MatchTab = "going" | "interested";

const TABS: { key: MatchTab; label: string }[] = [
  { key: "going", label: "Going" },
  { key: "interested", label: "Interested" },
];

export default function EventMatchesPage() {
  const router = useRouter();
  const params = useParams();
  const eventId = typeof params.eventId === "string" ? params.eventId : "";

  const [event, setEvent] = useState<EverBondEvent | null>(null);
  const [attendees, setAttendees] = useState<EventAttendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [likedIds, setLikedIds] = useState<Set<string>>(new Set());
  const [pendingId, setPendingId] = useState<string | null>(null);

  const { hydrated, getStatus } = useEventParticipation();
  const userStatus = hydrated ? getStatus(eventId) : null;

  const [tab, setTab] = useState<MatchTab>("going");

  const loadData = useCallback(async () => {
    if (!eventId) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const eventData = await fetchEventById(eventId);
      if (!eventData) {
        setNotFound(true);
        setEvent(null);
        setAttendees([]);
        return;
      }
      setEvent(eventData);
      setNotFound(false);
    } catch {
      setNotFound(true);
      setEvent(null);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  const loadAttendees = useCallback(async () => {
    if (!eventId) return;
    try {
      const list = await fetchEventAttendees(eventId, tab);
      setAttendees(list);
    } catch {
      setAttendees([]);
    }
  }, [eventId, tab]);

  useEffect(() => {
    if (hydrated) void loadData();
  }, [hydrated, loadData]);

  useEffect(() => {
    if (hydrated && event) void loadAttendees();
  }, [hydrated, event, loadAttendees]);

  const handleLike = async (attendee: EventAttendee) => {
    if (likedIds.has(attendee.id) || attendee.connected || pendingId) return;
    setPendingId(attendee.id);
    try {
      await addInteraction("crush", attendee.id, eventId);
      setLikedIds((prev) => new Set(prev).add(attendee.id));
      toastSuccess(`Liked ${attendee.firstName}`);
    } catch (e) {
      toastApiError(e, "Could not like this profile.");
    } finally {
      setPendingId(null);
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
              <p className="text-sm text-text-secondary">Loading matches…</p>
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
              <p className="text-lg font-bold">Event not found</p>
              <Link href="/events" className="mt-4 text-sm font-bold text-primary-rose">
                Back to events
              </Link>
            </section>
          </main>
        </div>
      </div>
    );
  }

  const canAccess =
    userStatus === "interested" || userStatus === "going";

  const tabButtons = (
    <div className="flex w-full gap-1 rounded-2xl border border-outline bg-surface-dim p-1 md:ml-auto md:w-auto md:shrink-0 md:rounded-[20px]">
      {TABS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          onClick={() => setTab(key)}
          className={`flex-1 whitespace-nowrap rounded-xl px-2 py-2 text-[11px] font-bold transition-all md:flex-none md:rounded-2xl md:px-4 md:py-2 md:text-xs ${
            tab === key
              ? "bg-surface text-primary-rose shadow-sm"
              : "text-text-secondary hover:text-text-primary"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );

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
            <div className={appShell.minimalContent}>
              {/* Mobile header */}
              <div className="mb-2 flex items-center gap-2 md:hidden">
                <button
                  type="button"
                  onClick={() => router.push(`/events/${eventId}`)}
                  className={authForm.backBtn}
                  aria-label="Back to event"
                >
                  <ChevronLeft size={18} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary-rose">
                    Event Match
                  </p>
                  <p className="truncate text-xs font-medium text-text-secondary">
                    {event.name}
                  </p>
                </div>
              </div>

              {/* Desktop header — tabs on the right */}
              <div className="hidden md:block pb-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => router.push(`/events/${eventId}`)}
                      className={authForm.backBtn}
                      aria-label="Back to event"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <div className="min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary-rose">
                        Event Match
                      </p>
                      <p className="truncate text-xs font-medium text-text-secondary">
                        {event.name}
                      </p>
                    </div>
                  </div>
                  {canAccess ? tabButtons : null}
                </div>
              </div>

              {/* Mobile tabs */}
              {canAccess ? (
                <div className="pb-3 md:hidden">{tabButtons}</div>
              ) : null}

              <div className="max-md:pt-0">
                {!canAccess ? (
                  <div className="py-16 text-center">
                    <p className="text-base font-bold text-text-primary">
                      Join this event first
                    </p>
                    <p className="mt-2 text-sm text-text-secondary">
                      Mark the event as Interested or Going to browse matches.
                    </p>
                    <Link
                      href={`/events/${eventId}`}
                      className="mt-6 inline-block rounded-full bg-brand-gradient px-6 py-2.5 text-xs font-black text-white"
                    >
                      View event
                    </Link>
                  </div>
                ) : attendees.length === 0 ? (
                  <p className="py-12 text-center text-sm text-text-secondary">
                    No matches in this tab yet.
                  </p>
                ) : (
                  <div className={appShell.matchCardGrid}>
                    {attendees.map((attendee) => (
                      <EventMatchCard
                        key={attendee.id}
                        attendee={attendee}
                        liked={likedIds.has(attendee.id)}
                        liking={pendingId === attendee.id}
                        onLike={() => void handleLike(attendee)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
