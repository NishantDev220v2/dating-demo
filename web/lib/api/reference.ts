import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest } from "@/lib/api/client";
import { cachedRequest } from "@/lib/api/request-cache";
import type { RefOption } from "@/lib/setup-utils";

const REFERENCE_TTL_MS = 30 * 60 * 1000;

export async function fetchGenders(): Promise<RefOption[]> {
  return cachedRequest(
    "genders",
    async () => {
      const res = await apiRequest<RefOption[]>(ENDPOINTS.GENDERS);
      return res.data ?? [];
    },
    REFERENCE_TTL_MS,
  );
}

export async function fetchMaritalStatuses(): Promise<RefOption[]> {
  return cachedRequest(
    "marital-statuses",
    async () => {
      const res = await apiRequest<RefOption[]>(ENDPOINTS.MARITAL_STATUSES);
      return res.data ?? [];
    },
    REFERENCE_TTL_MS,
  );
}

export async function fetchReligions(): Promise<RefOption[]> {
  return cachedRequest(
    "religions",
    async () => {
      const res = await apiRequest<RefOption[]>(ENDPOINTS.RELIGIONS);
      return res.data ?? [];
    },
    REFERENCE_TTL_MS,
  );
}

export async function fetchLookingForOptions(): Promise<RefOption[]> {
  return cachedRequest(
    "discovery-option:lookingFor",
    async () => {
      const res = await apiRequest<{ options: RefOption[] }>(
        `${ENDPOINTS.DISCOVERY_OPTIONS}?category=lookingFor`,
        { auth: true },
      );
      return res.data?.options ?? [];
    },
    REFERENCE_TTL_MS,
  );
}
