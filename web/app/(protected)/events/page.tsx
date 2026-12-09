"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Shield, SlidersHorizontal, Sparkles } from "lucide-react";
import AppSidebar from "@/components/AppSidebar";
import TopBar from "@/components/TopBar";
import EventCard from "@/components/events/EventCard";
import {
  countActiveEventFilters,
  EventsFiltersPanel,
  EventsPrivacyPanel,
  type EventsPanel,
} from "@/components/events/EventsToolbarPanels";
import { appShell } from "@/lib/app-shell";
import { fetchEvents } from "@/lib/api/events";
import { useEventParticipation } from "@/lib/events/participation";
import { useSidebarData } from "@/lib/hooks/use-sidebar-data";
import type {
  EverBondEvent,
  EventCategory,
  EventDateFilter,
  EventDistanceFilter,
} from "@/lib/events/types";

type ListTab = "upcoming" | "my";

function mobileToolbarBtnClass(active: boolean): string {
  return `relative flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
    active
      ? "border-primary-rose/35 bg-primary-rose/8 text-primary-rose"
      : "border-outline bg-surface text-text-secondary"
  }`;
}

function toolbarBtnClass(active: boolean): string {
  return `inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition-all ${
    active
      ? "border-primary-rose/35 bg-primary-rose/8 text-primary-rose"
      : "border-outline bg-surface text-text-primary hover:border-primary-rose/25"
  }`;
}

export default function EventsPage() {
  const { user } = useSidebarData();
  const isFreeUser = !user.isPremium;
  const { hydrated, getStatus, privacy, updatePrivacy } =
    useEventParticipation();

  const [tab, setTab] = useState<ListTab>("upcoming");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [category, setCategory] = useState<EventCategory | "all">("all");
  const [dateFilter, setDateFilter] = useState<EventDateFilter>("all");
  const [distanceFilter, setDistanceFilter] =
    useState<EventDistanceFilter>("all");
  const [activePanel, setActivePanel] = useState<EventsPanel>(null);
  const [events, setEvents] = useState<EverBondEvent[]>([]);
  const [locationLabel, setLocationLabel] = useState("Near you");
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const activeFilterCount = countActiveEventFilters({
    category,
    dateFilter,
    distanceFilter,
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadEvents = useCallback(async () => {
    if (!hydrated) return;
    setLoadingEvents(true);
    setLoadError(null);
    try {
      const res = await fetchEvents({
        search: debouncedSearch || undefined,
        category,
        dateFilter,
        distanceFilter,
        onlyMy: tab === "my",
      });
      setEvents(res.events);
      if (res.locationLabel) setLocationLabel(res.locationLabel);
    } catch {
      setEvents([]);
      setLoadError("Could not load events. Please try again.");
    } finally {
      setLoadingEvents(false);
    }
  }, [
    hydrated,
    debouncedSearch,
    category,
    dateFilter,
    distanceFilter,
    tab,
  ]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const togglePanel = (panel: Exclude<EventsPanel, null>) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  };

  const clearFilters = () => {
    setCategory("all");
    setDateFilter("all");
    setDistanceFilter("all");
  };

  const isLoading = !hydrated || loadingEvents;

  return (
    <div className={appShell.page}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-[420px] w-[420px] rounded-full bg-primary-rose/10 blur-3xl dark:bg-primary-rose/8" />
        <div className="absolute -bottom-32 -right-32 h-[420px] w-[420px] rounded-full bg-secondary-coral/12 blur-3xl dark:bg-secondary-coral/8" />
      </div>

      <div className={appShell.layout}>
        <AppSidebar />

        <main className={appShell.main}>
          <TopBar
            placeholder="Search nearby events..."
            searchValue={search}
            onSearchChange={setSearch}
          />

          <section className={appShell.scrollContent}>
            <div className={appShell.responsivePageShell}>
              <div className={appShell.responsivePageHeader}>
                {/* Mobile — compact header */}
                <div className="md:hidden">
                  <div className="mb-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h1 className="font-display text-2xl font-semibold tracking-tight text-text-primary">
                        Events
                      </h1>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary-rose">
                          {locationLabel}
                        </p>
                        {isFreeUser && (
                          <Link
                            href="/premium"
                            className="inline-flex items-center gap-0.5 rounded-full bg-secondary-coral/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-[#9E5A14] dark:text-secondary-coral"
                          >
                            <Sparkles size={10} className="text-[#9E5A14] dark:text-secondary-coral" />
                            <span>Free: 3 Events</span>
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => togglePanel("filters")}
                        className={mobileToolbarBtnClass(activePanel === "filters")}
                        aria-expanded={activePanel === "filters"}
                        aria-label="Filters"
                      >
                        <SlidersHorizontal size={15} />
                        {activeFilterCount > 0 && (
                          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-rose px-1 text-[9px] font-black text-white">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePanel("privacy")}
                        className={mobileToolbarBtnClass(activePanel === "privacy")}
                        aria-expanded={activePanel === "privacy"}
                        aria-label="Privacy"
                      >
                        <Shield size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-1 rounded-[20px] border border-outline bg-surface-dim p-1">
                    {(
                      [
                        { key: "upcoming", label: "Upcoming" },
                        { key: "my", label: "My events" },
                      ] as const
                    ).map(({ key, label }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTab(key)}
                        className={`flex-1 whitespace-nowrap rounded-2xl px-3 py-2 text-xs font-bold transition-all ${
                          tab === key
                            ? "bg-surface text-primary-rose shadow-sm"
                            : "text-text-secondary"
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Desktop — compact header */}
                <div className="hidden md:block">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <h1 className="font-display text-2xl font-semibold tracking-tight text-text-primary">
                        Events
                      </h1>
                      <span className="rounded-full bg-primary-rose/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-rose">
                        {locationLabel}
                      </span>
                      {isFreeUser && (
                        <Link
                          href="/premium"
                          className="flex items-center gap-1 rounded-full bg-secondary-coral/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#9E5A14] dark:text-secondary-coral transition-colors hover:bg-secondary-coral/30"
                        >
                          <Sparkles size={11} className="text-[#9E5A14] dark:text-secondary-coral" />
                          <span>Free: 3 Events</span>
                        </Link>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <div className="flex gap-1 rounded-2xl border border-outline bg-surface-dim p-1">
                        {(
                          [
                            { key: "upcoming", label: "Upcoming" },
                            { key: "my", label: "My events" },
                          ] as const
                        ).map(({ key, label }) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setTab(key)}
                            className={`whitespace-nowrap rounded-xl px-3.5 py-1.5 text-[11px] font-bold transition-all ${
                              tab === key
                                ? "bg-surface text-primary-rose shadow-sm"
                                : "text-text-secondary hover:text-text-primary"
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => togglePanel("filters")}
                        className={toolbarBtnClass(activePanel === "filters")}
                        aria-expanded={activePanel === "filters"}
                      >
                        <SlidersHorizontal size={13} />
                        Filters
                        {activeFilterCount > 0 && (
                          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-primary-rose px-1 text-[9px] font-black text-white">
                            {activeFilterCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => togglePanel("privacy")}
                        className={toolbarBtnClass(activePanel === "privacy")}
                        aria-expanded={activePanel === "privacy"}
                      >
                        <Shield size={13} />
                        Privacy
                      </button>
                    </div>
                  </div>
                </div>

                {activePanel === "filters" && (
                  <EventsFiltersPanel
                    category={category}
                    dateFilter={dateFilter}
                    distanceFilter={distanceFilter}
                    activeCount={activeFilterCount}
                    onCategoryChange={setCategory}
                    onDateChange={setDateFilter}
                    onDistanceChange={setDistanceFilter}
                    onClear={clearFilters}
                    onClose={() => setActivePanel(null)}
                  />
                )}

                {activePanel === "privacy" && (
                  <EventsPrivacyPanel
                    privacy={privacy}
                    onUpdate={updatePrivacy}
                    onClose={() => setActivePanel(null)}
                  />
                )}
              </div>

              <div className={appShell.responsivePageBody}>
                {isLoading ? (
                  <p className="py-16 text-center text-sm text-text-secondary">
                    Loading events…
                  </p>
                ) : loadError ? (
                  <div className="flex flex-col items-center py-20 text-center">
                    <p className="text-sm text-text-secondary">{loadError}</p>
                    <button
                      type="button"
                      onClick={() => loadEvents()}
                      className="mt-4 rounded-full bg-brand-gradient px-5 py-2 text-xs font-black text-white"
                    >
                      Retry
                    </button>
                  </div>
                ) : events.length === 0 ? (
                  <div className="flex flex-col items-center py-20 text-center">
                    <CalendarDays className="mb-4 h-12 w-12 text-text-secondary/30" />
                    <h2 className="text-lg font-black text-text-primary">
                      {tab === "my"
                        ? "No events saved yet"
                        : "No events found"}
                    </h2>
                    <p className="mt-2 max-w-sm text-sm text-text-secondary">
                      {tab === "my"
                        ? "Mark events as Interested or Going to see them here."
                        : "Try adjusting your search or filters."}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 xl:grid-cols-4 mt-1 md:mt-1.5">
                    {(isFreeUser ? events.slice(0, 3) : events).map((event) => (
                      <EventCard
                        key={event.id}
                        event={event}
                        status={getStatus(event.id) ?? event.myStatus ?? null}
                      />
                    ))}

                    {/* Premium Upgrade Teaser Card for Free Users */}
                    {isFreeUser && (
                      <div className="relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-outline bg-surface p-5 shadow-[0_14px_34px_-14px_rgba(34,24,20,0.16)] backdrop-blur-xl">
                        <div className="pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full bg-secondary-coral/20 blur-2xl" />
                        <div>
                          <div className="mb-3 flex items-center justify-between">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-[#FFFDF9] shadow-md shadow-primary-rose/20">
                              <Sparkles className="h-5 w-5" />
                            </div>
                            <span className="rounded-full bg-secondary-coral/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#9E5A14] dark:text-secondary-coral">
                              Premium VIP
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-semibold tracking-tight text-text-primary">
                            Unlock Full Event Calendar
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-text-secondary">
                            Free accounts can view up to 3 events. Upgrade to Duple Match Premium to discover all upcoming mixers, attendee lists, and RSVP!
                          </p>
                        </div>

                        <div className="mt-5 pt-3 border-t border-border">
                          <Link
                            href="/premium"
                            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-brand-gradient py-2.5 text-xs font-bold text-[#FFFDF9] shadow-md shadow-primary-rose/25 transition-transform hover:scale-[1.02] active:scale-95"
                          >
                            <span>Unlock All Events</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    )}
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
