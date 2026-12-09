import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest, ApiError } from "@/lib/api/client";
import {
  cachedRequest,
  getCachedRequest,
  invalidateCachedRequest,
  invalidateCachedRequestPrefix,
} from "@/lib/api/request-cache";
import type { RefOption } from "@/lib/setup-utils";

export type DiscoverySettingRecord = {
  _id?: string;
  ageRange?: number;
  discoveryRadius?: number;
  interestedGender?: { _id?: string; name?: string } | string;
  lookingFor?: RefOption[];
  openTo?: RefOption[];
  languages?: RefOption[];
  familyPlans?: RefOption[];
  loveStyle?: RefOption[];
  pets?: RefOption[];
  drinking?: RefOption[];
  smoking?: RefOption[];
};

export type DiscoverySettingsResponse = {
  discoverySetting: DiscoverySettingRecord;
};

export type SaveDiscoverySettingsBody = {
  discoveryRadius?: number;
  ageRange?: number;
  interestedGender?: string;
  options?: Record<string, string[]>;
};

export const DISCOVERY_CATEGORIES = [
  "lookingFor",
  "openTo",
  "languages",
  "familyPlans",
  "loveStyle",
  "pets",
  "drinking",
  "smoking",
] as const;

export type DiscoveryCategory = (typeof DISCOVERY_CATEGORIES)[number];

const REFERENCE_TTL_MS = 30 * 60 * 1000;
const SETTINGS_TTL_MS = 60 * 1000;

const ALL_OPTIONS_CACHE_KEY = "discovery-options:all";

async function fetchDiscoveryCategoryOptionsRaw(
  category: DiscoveryCategory,
): Promise<RefOption[]> {
  const res = await apiRequest<{ options: RefOption[] }>(
    `${ENDPOINTS.DISCOVERY_OPTIONS}?category=${category}`,
    { auth: true },
  );
  return res.data?.options ?? [];
}

/** All discovery option lists in one deduplicated fetch (settings page). */
export async function fetchAllDiscoveryCategoryOptions(): Promise<
  Record<DiscoveryCategory, RefOption[]>
> {
  return cachedRequest(ALL_OPTIONS_CACHE_KEY, async () => {
    const lists = await Promise.all(
      DISCOVERY_CATEGORIES.map((category) =>
        fetchDiscoveryCategoryOptionsRaw(category),
      ),
    );

    const optionsByCategory = {} as Record<DiscoveryCategory, RefOption[]>;
    DISCOVERY_CATEGORIES.forEach((category, index) => {
      optionsByCategory[category] = lists[index] ?? [];
    });

    return optionsByCategory;
  }, REFERENCE_TTL_MS);
}

export async function fetchDiscoveryCategoryOptions(
  category: DiscoveryCategory,
): Promise<RefOption[]> {
  const all = getCachedRequest<Record<DiscoveryCategory, RefOption[]>>(
    ALL_OPTIONS_CACHE_KEY,
  );
  if (all?.[category]) {
    return all[category];
  }

  return cachedRequest(
    `discovery-option:${category}`,
    () => fetchDiscoveryCategoryOptionsRaw(category),
    REFERENCE_TTL_MS,
  );
}

export async function fetchDiscoverySettings(): Promise<DiscoverySettingRecord | null> {
  return cachedRequest(
    "discovery-settings",
    async () => {
      try {
        const res = await apiRequest<DiscoverySettingsResponse>(
          ENDPOINTS.DISCOVERY_SETTINGS,
          { auth: true },
        );
        return res.data?.discoverySetting ?? null;
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
    SETTINGS_TTL_MS,
  );
}

export async function saveDiscoverySettings(
  body: SaveDiscoverySettingsBody,
): Promise<void> {
  await apiRequest<{ settings: DiscoverySettingRecord }>(
    ENDPOINTS.DISCOVERY_SETTINGS,
    {
      method: "POST",
      auth: true,
      body: JSON.stringify(body),
    },
  );
  invalidateCachedRequest("discovery-settings");
}

export function invalidateDiscoveryOptionsCache(): void {
  invalidateCachedRequest(ALL_OPTIONS_CACHE_KEY);
  invalidateCachedRequestPrefix("discovery-option:");
}
