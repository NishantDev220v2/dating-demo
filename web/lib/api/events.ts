import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest } from "@/lib/api/client";
import type {
  EverBondEvent,
  EventAttendee,
  EventCategory,
  EventDateFilter,
  EventDistanceFilter,
  EventParticipationStatus,
  EventPrivacySettings,
  ProfileEventsResponse,
} from "@/lib/events/types";

export type EventsListResponse = {
  events: EverBondEvent[];
  isPremium?: boolean;
  isLimitedBySubscription?: boolean;
  totalAvailableEvents?: number;
  locationLabel?: string;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    pages: number;
  };
};

export async function fetchEvents(params: {
  search?: string;
  category?: EventCategory | "all";
  dateFilter?: EventDateFilter;
  distanceFilter?: EventDistanceFilter;
  onlyMy?: boolean;
  page?: number;
  limit?: number;
}): Promise<EventsListResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.category && params.category !== "all") query.set("category", params.category);
  if (params.dateFilter && params.dateFilter !== "all") query.set("dateFilter", params.dateFilter);
  if (params.distanceFilter && params.distanceFilter !== "all") {
    query.set("distanceFilter", params.distanceFilter);
  }
  if (params.onlyMy) query.set("onlyMy", "true");
  if (params.page != null) query.set("page", String(params.page));
  if (params.limit != null) query.set("limit", String(params.limit));

  const qs = query.toString();
  const path = qs ? `${ENDPOINTS.EVENTS}?${qs}` : ENDPOINTS.EVENTS;
  const res = await apiRequest<EventsListResponse>(path, { auth: true });
  return res.data ?? { events: [] };
}

export async function fetchEventById(eventId: string): Promise<EverBondEvent | null> {
  const res = await apiRequest<{ event: EverBondEvent }>(`${ENDPOINTS.EVENTS}/${eventId}`, {
    auth: true,
  });
  return res.data?.event ?? null;
}

export async function setEventParticipation(
  eventId: string,
  status: EventParticipationStatus
): Promise<EventParticipationStatus | null> {
  const res = await apiRequest<{ status: EventParticipationStatus | null }>(
    `${ENDPOINTS.EVENTS}/${eventId}/participation`,
    {
      auth: true,
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }
  );
  return res.data?.status ?? null;
}

export async function fetchMyParticipation(): Promise<
  Record<string, EventParticipationStatus>
> {
  const res = await apiRequest<{ participation: Record<string, EventParticipationStatus> }>(
    `${ENDPOINTS.EVENTS}/participation/me`,
    { auth: true }
  );
  return res.data?.participation ?? {};
}

export async function fetchEventAttendees(
  eventId: string,
  status?: "going" | "interested" | "recommended"
): Promise<EventAttendee[]> {
  const query = status ? `?status=${status}` : "";
  const res = await apiRequest<{ attendees: EventAttendee[] }>(
    `${ENDPOINTS.EVENTS}/${eventId}/attendees${query}`,
    { auth: true }
  );
  return res.data?.attendees ?? [];
}

export async function fetchUserProfileEvents(
  userId: string
): Promise<ProfileEventsResponse> {
  const res = await apiRequest<ProfileEventsResponse>(
    `${ENDPOINTS.EVENTS}/users/${userId}/profile`,
    { auth: true }
  );
  return res.data ?? { upcoming: [], past: [], hidden: false };
}

export async function fetchEventPrivacy(): Promise<EventPrivacySettings> {
  const res = await apiRequest<EventPrivacySettings>(
    `${ENDPOINTS.EVENTS}/privacy/settings`,
    { auth: true }
  );
  return (
    res.data ?? {
      publicParticipation: true,
      showInEventMatch: true,
    }
  );
}

export async function updateEventPrivacy(
  patch: Partial<EventPrivacySettings>
): Promise<EventPrivacySettings> {
  const res = await apiRequest<EventPrivacySettings>(
    `${ENDPOINTS.EVENTS}/privacy/settings`,
    {
      auth: true,
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }
  );
  return (
    res.data ?? {
      publicParticipation: true,
      showInEventMatch: true,
    }
  );
}
