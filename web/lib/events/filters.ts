import type {
  EverBondEvent,
  EventCategory,
  EventDateFilter,
  EventDistanceFilter,
} from "@/lib/events/types";

export function formatEventDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatEventTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function formatEventDateTime(iso: string): string {
  return `${formatEventDate(iso)} · ${formatEventTime(iso)}`;
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function matchesDateFilter(startsAt: string, filter: EventDateFilter): boolean {
  if (filter === "all") return true;
  const eventDate = new Date(startsAt);
  if (Number.isNaN(eventDate.getTime())) return false;

  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  if (filter === "today") {
    return eventDate >= todayStart && eventDate <= todayEnd;
  }

  if (filter === "week") {
    const weekEnd = new Date(todayStart);
    weekEnd.setDate(weekEnd.getDate() + 7);
    return eventDate >= todayStart && eventDate <= weekEnd;
  }

  const monthEnd = new Date(todayStart);
  monthEnd.setDate(monthEnd.getDate() + 30);
  return eventDate >= todayStart && eventDate <= monthEnd;
}

function matchesDistanceFilter(
  miles: number,
  filter: EventDistanceFilter,
): boolean {
  if (filter === "all") return true;
  return miles <= Number(filter);
}

export function filterEvents(
  events: EverBondEvent[],
  opts: {
    search?: string;
    category?: EventCategory | "all";
    dateFilter?: EventDateFilter;
    distanceFilter?: EventDistanceFilter;
    myEventIds?: Set<string>;
    onlyMyEvents?: boolean;
  },
): EverBondEvent[] {
  const query = opts.search?.trim().toLowerCase() ?? "";
  const category = opts.category ?? "all";
  const dateFilter = opts.dateFilter ?? "all";
  const distanceFilter = opts.distanceFilter ?? "all";

  return events
    .filter((event) => {
      if (opts.onlyMyEvents && !opts.myEventIds?.has(event.id)) return false;
      if (category !== "all" && event.category !== category) return false;
      if (!matchesDateFilter(event.startsAt, dateFilter)) return false;
      if (!matchesDistanceFilter(event.distanceMiles, distanceFilter)) {
        return false;
      }
      if (!query) return true;
      const haystack = [
        event.name,
        event.description,
        event.category,
        event.location,
        event.city,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    })
    .sort(
      (a, b) =>
        new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
    );
}
