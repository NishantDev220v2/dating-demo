import type { DiscoveryUser } from "@/lib/api/discover";
import { resolveMatchPercentage } from "@/lib/match-percentage";

export type LikeProfile = {
  id: string;
  name: string;
  age: number;
  location: string;
  match: number;
  image: string;
  online: boolean;
  tags: string[];
  /** Present when this like originated from an event match page */
  fromEvent?: boolean;
  eventId?: string;
  eventName?: string;
  isLocked?: boolean;
};

type DiscoverySettings = {
  lookingFor?: Array<{ option?: string; name?: string }>;
};

type InteractionUser = DiscoveryUser & {
  discoverySettings?: DiscoverySettings | null;
  fromEvent?: boolean;
  eventId?: string;
  eventName?: string;
};

function calcAge(dob?: string, age?: number | null): number {
  if (typeof age === "number" && !Number.isNaN(age)) return age;
  if (!dob) return 0;
  const born = new Date(dob);
  if (Number.isNaN(born.getTime())) return 0;
  const today = new Date();
  let years = today.getFullYear() - born.getFullYear();
  const m = today.getMonth() - born.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < born.getDate())) years -= 1;
  return Math.max(0, years);
}

function displayName(user: InteractionUser): string {
  const first = user.firstName?.trim() ?? "";
  const last = user.lastName?.trim() ?? "";
  const combined = `${first} ${last}`.trim();
  if (combined) return combined;
  if (user.fullName?.trim()) return user.fullName.trim();
  return "Member";
}

function primaryImage(user: InteractionUser): string {
  if (user.profilePicture?.url) return user.profilePicture.url;
  if (user.pictures?.[0]?.url) return user.pictures[0].url;
  return "/images/discoverypage.png";
}

function extractTags(user: InteractionUser): string[] {
  const lookingFor = user.discoverySettings?.lookingFor;
  if (Array.isArray(lookingFor) && lookingFor.length > 0) {
    const labels = lookingFor
      .map((item) => item.option ?? item.name)
      .filter((label): label is string => Boolean(label));
    if (labels.length > 0) return labels.slice(0, 2);
  }
  return ["Travel", "Music"];
}

export function mapInteractionUserToLikeProfile(
  user: InteractionUser,
  index = 0,
): LikeProfile | null {
  const id = user.id ?? user._id;
  if (!id) return null;

  const name = displayName(user);
  const age = calcAge(user.dob, user.age);

  const isLocked = Boolean((user as any).isLocked);
  const match = isLocked ? 95 : resolveMatchPercentage(user);

  const location =
    user.locationText ||
    user.location ||
    (user.distance != null ? `${user.distance} km away` : "Nearby");

  return {
    id,
    name: isLocked ? "Duple Match Member" : name,
    age: isLocked ? 0 : age,
    location: isLocked ? "Location hidden" : location,
    match,
    image: primaryImage(user),
    online: false,
    tags: isLocked ? ["Duple Match Member"] : extractTags(user),
    fromEvent: Boolean(user.fromEvent && user.eventName),
    eventId: user.eventId,
    eventName: user.eventName,
    isLocked,
  };
}

export function mapInteractionUsers(users: DiscoveryUser[]): LikeProfile[] {
  return users
    .map((user, index) =>
      mapInteractionUserToLikeProfile(user as InteractionUser, index),
    )
    .filter((p): p is LikeProfile => p != null);
}
