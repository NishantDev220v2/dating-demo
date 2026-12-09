import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest } from "@/lib/api/client";
import type { DiscoveryUser } from "@/lib/api/discover";

export type InteractionListResponse = {
  users: DiscoveryUser[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalUsers: number;
    limit: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
};

export type InteractionListParams = {
  page?: number;
  limit?: number;
  search?: string;
};

function buildQuery(params: InteractionListParams): string {
  const query = new URLSearchParams();
  if (params.page != null) query.set("page", String(params.page));
  if (params.limit != null) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

/** Users you crushed — GET /interaction?interactionType=crush */
export async function fetchMyCrushes(
  params: InteractionListParams = {},
): Promise<InteractionListResponse> {
  const query = new URLSearchParams();
  query.set("interactionType", "crush");
  if (params.page != null) query.set("page", String(params.page));
  if (params.limit != null) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);

  const res = await apiRequest<InteractionListResponse>(
    `${ENDPOINTS.INTERACTION}?${query.toString()}`,
    { auth: true },
  );
  return res.data ?? { users: [] };
}

/** Favorited / standout profiles — GET /interaction?interactionType=favorite */
export async function fetchFavorites(
  params: InteractionListParams = {},
): Promise<InteractionListResponse> {
  const query = new URLSearchParams();
  query.set("interactionType", "favorite");
  if (params.page != null) query.set("page", String(params.page));
  if (params.limit != null) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);

  const res = await apiRequest<InteractionListResponse>(
    `${ENDPOINTS.INTERACTION}?${query.toString()}`,
    { auth: true },
  );
  return res.data ?? { users: [] };
}

/** Users who crushed you — GET /interaction/crush-on-me */
export async function fetchCrushOnMe(
  params: InteractionListParams = {},
): Promise<InteractionListResponse> {
  const res = await apiRequest<InteractionListResponse>(
    `${ENDPOINTS.INTERACTION_CRUSH_ON_ME}${buildQuery(params)}`,
    { auth: true },
  );
  return res.data ?? { users: [] };
}

/** Count of people who liked you (Crush on You). */
export async function fetchCrushOnMeCount(): Promise<number> {
  try {
    const data = await fetchCrushOnMe({ page: 1, limit: 1 });
    const total = data.pagination?.totalUsers;
    if (typeof total === "number" && Number.isFinite(total)) {
      return Math.max(0, total);
    }
    return data.users?.length ?? 0;
  } catch {
    return 0;
  }
}
