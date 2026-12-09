import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest } from "@/lib/api/client";

export type DiscoveryUser = {
  _id: string;
  id?: string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  dob?: string;
  age?: number | null;
  profilePicture?: { url?: string } | null;
  pictures?: { url?: string }[];
  gender?: { _id?: string; name?: string } | string;
  maritalStatus?: { name?: string } | string;
  discoveryRadius?: number;
  matchPercentage?: number;
  interests?: string[];
  distance?: number | null;
  location?: string;
  locationText?: string;
  discoverySettings?: Record<string, unknown> | null;
};

export type SearchUsersResponse = {
  users: DiscoveryUser[];
  priority?: number;
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type InteractionType = "crush" | "reject" | "favorite";

export type ChatMatchUser = {
  _id: string;
  id?: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  profilePicture?: { url?: string } | null;
  pictures?: { url?: string }[];
  chatId?: string;
  e2eePublicKey?: string | null;
  e2eeKeyId?: string | null;
  e2eePublicKeyHistory?: Array<{
    keyId?: string | null;
    publicKey?: string | null;
    retiredAt?: string | null;
  }> | null;
  lastMessage?: {
    text?: string;
    message?: string;
    imageUrl?: string;
    type?: "text" | "image" | "e2ee";
    timestamp?: number;
    ct?: string;
  } | null;
  matchedAt?: number;
  chatExpiresAt?: number;
  canChat?: boolean;
  isChatExpired?: boolean;
};

export type ChatMatchesResponse = {
  users: ChatMatchUser[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalUsers: number;
    limit: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
};

export async function searchDiscoveryUsers(
  params: { page?: number; limit?: number; search?: string } = {},
): Promise<SearchUsersResponse> {
  const query = new URLSearchParams();
  if (params.page != null) query.set("page", String(params.page));
  if (params.limit != null) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);

  const qs = query.toString();
  const path = qs
    ? `${ENDPOINTS.DISCOVERY_SEARCH_USERS}?${qs}`
    : ENDPOINTS.DISCOVERY_SEARCH_USERS;

  const res = await apiRequest<SearchUsersResponse>(path, { auth: true });
  return res.data ?? { users: [] };
}

export async function addInteraction(
  interactionType: InteractionType,
  toUserId: string,
  eventId?: string,
): Promise<void> {
  const query = new URLSearchParams({ interactionType });
  await apiRequest<unknown>(
    `${ENDPOINTS.INTERACTION}?${query.toString()}`,
    {
      method: "POST",
      auth: true,
      body: JSON.stringify({
        toUserId,
        ...(eventId ? { eventId } : {}),
      }),
    },
  );
}

export async function fetchChatMatches(
  params: { page?: number; limit?: number; search?: string } = {},
): Promise<ChatMatchesResponse> {
  const query = new URLSearchParams();
  if (params.page != null) query.set("page", String(params.page));
  if (params.limit != null) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);

  const qs = query.toString();
  const path = qs
    ? `${ENDPOINTS.CHAT_MATCHES}?${qs}`
    : ENDPOINTS.CHAT_MATCHES;

  const res = await apiRequest<ChatMatchesResponse>(path, { auth: true });
  return res.data ?? { users: [] };
}
