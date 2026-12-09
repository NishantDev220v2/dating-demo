import {
  mapInteractionUserToLikeProfile,
  type LikeProfile,
} from "@/lib/likes-mappers";
import type { DiscoveryUser } from "@/lib/api/discover";
import { resolveMatchPercentage } from "@/lib/match-percentage";

export type StandoutProfile = LikeProfile & {
  role: string;
};

export function mapInteractionUserToStandout(
  user: DiscoveryUser,
  index = 0,
): StandoutProfile | null {
  const base = mapInteractionUserToLikeProfile(user, index);
  if (!base) return null;

  const settings = (
    user as DiscoveryUser & {
      discoverySettings?: {
        lookingFor?: Array<{ option?: string; name?: string }>;
      };
    }
  ).discoverySettings;

  const role =
    settings?.lookingFor?.[0]?.option ??
    settings?.lookingFor?.[0]?.name ??
    base.tags[0] ??
    "Duple Match Member";

  const match = resolveMatchPercentage(user);

  return {
    ...base,
    role,
    match,
  };
}

export function mapStandoutUsers(users: DiscoveryUser[]): StandoutProfile[] {
  return users
    .map((user, index) => mapInteractionUserToStandout(user, index))
    .filter((p): p is StandoutProfile => p != null);
}
