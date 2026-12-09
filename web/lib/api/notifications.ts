import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest } from "@/lib/api/client";

export type NotificationEventType =
  | "NEW_MESSAGE"
  | "CRUSH"
  | "FAVORITE"
  | "REJECT"
  | "MATCH"
  | "EVENT_NEARBY"
  | "EVENT_APPROACHING"
  | "EVENT_UPDATED"
  | "EVENT_MATCH"
  | "EVENT_CONNECTION";

export const EVENT_NOTIFICATION_TYPES: NotificationEventType[] = [
  "EVENT_NEARBY",
  "EVENT_APPROACHING",
  "EVENT_UPDATED",
  "EVENT_MATCH",
  "EVENT_CONNECTION",
];

export type ApiNotification = {
  _id: string;
  message: string;
  eventType: NotificationEventType;
  type?: NotificationEventType;
  title?: string;
  image?: string;
  userImage?: string;
  eventImage?: string;
  data?: {
    fromUserId?: string | { _id?: string; id?: string };
    senderId?: string | { _id?: string; id?: string };
    senderName?: string;
    chatId?: string;
    eventId?: string;
    eventName?: string;
    otherUserId?: string;
    deeplink?: string;
    image?: string;
    userImage?: string;
    eventImage?: string;
    eventCoverImage?: string;
    user?: {
      _id?: string;
      id?: string;
      fullName?: string;
      firstName?: string;
      lastName?: string;
      pictures?: { url?: string }[];
      profilePicture?: { url?: string } | string | null;
    };
    event?: {
      _id?: string;
      id?: string;
      name?: string;
      coverImage?: string;
      category?: string;
      startsAt?: string;
      location?: string;
      city?: string;
      state?: string;
    };
  };
  isRead?: boolean;
  readStatus?: boolean;
  createdAt: string;
};

type BackendPagination = {
  page: number;
  limit: number;
  total: number;
  pages: number;
};

export type NotificationsListResponse = {
  notifications: ApiNotification[];
  pagination: {
    currentPage: number;
    totalPages: number;
    total: number;
    limit: number;
    hasNextPage: boolean;
  };
};

export type NotificationsListParams = {
  page?: number;
  limit?: number;
  readStatus?: boolean;
};

function normalizePagination(p: BackendPagination) {
  return {
    currentPage: p.page,
    totalPages: p.pages,
    total: p.total,
    limit: p.limit,
    hasNextPage: p.page < p.pages,
  };
}

/** GET /notification?page&limit — same as mobile fetchAllNotifications */
export async function fetchNotifications(
  params: NotificationsListParams = {},
): Promise<NotificationsListResponse> {
  const query = new URLSearchParams();
  if (params.page != null) query.set("page", String(params.page));
  if (params.limit != null) query.set("limit", String(params.limit));
  if (params.readStatus != null) {
    query.set("readStatus", String(params.readStatus));
  }

  const qs = query.toString();
  const path = qs
    ? `${ENDPOINTS.NOTIFICATIONS}?${qs}`
    : ENDPOINTS.NOTIFICATIONS;

  const res = await apiRequest<{
    notifications: ApiNotification[];
    pagination: BackendPagination;
  }>(path, { auth: true });

  const payload = res.data ?? { notifications: [], pagination: { page: 1, limit: 10, total: 0, pages: 0 } };
  return {
    notifications: payload.notifications ?? [],
    pagination: normalizePagination(
      payload.pagination ?? { page: 1, limit: 10, total: 0, pages: 0 },
    ),
  };
}

export async function markNotificationsAsRead(
  notificationIds: string[],
): Promise<void> {
  await apiRequest<unknown>(`${ENDPOINTS.NOTIFICATIONS}/read`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify({ notificationIds }),
  });
}

export async function deleteNotifications(
  notificationIds: string[],
): Promise<void> {
  await apiRequest<unknown>(ENDPOINTS.NOTIFICATIONS, {
    method: "DELETE",
    auth: true,
    body: JSON.stringify({ notificationIds }),
  });
}

/** Unread count via paginated list (readStatus=false). */
export async function fetchUnreadNotificationCount(): Promise<number> {
  try {
    const data = await fetchNotifications({
      page: 1,
      limit: 1,
      readStatus: false,
    });
    return data.pagination?.total ?? 0;
  } catch {
    return 0;
  }
}
