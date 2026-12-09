import type { NamedRef, UserProfile } from "@/lib/api/profile";

export type ProfileViewModel = {
  displayName: string;
  age: number | null;
  avatarUrl: string;
  locationLabel: string;
  tags: string[];
  completionPercent: number;
  isPremium: boolean;
  profileComplete: boolean;
  incompleteProfileStep?: number;
};

const FALLBACK_AVATAR = "/images/discoverypage.png";

function refName(ref?: NamedRef): string | undefined {
  if (!ref) return undefined;
  if (typeof ref === "string") return ref;
  return ref.name?.trim() || undefined;
}

export function mapUserProfileToView(profile: UserProfile): ProfileViewModel {
  const first = profile.firstName?.trim() ?? "";
  const last = profile.lastName?.trim() ?? "";
  const name =
    `${first} ${last}`.trim() ||
    profile.fullName?.trim() ||
    "Member";

  const tags: string[] = [];
  const gender = refName(profile.gender);
  const religion = refName(profile.religion);
  const marital = refName(profile.maritalStatus);

  if (gender) tags.push(gender);
  if (religion) tags.push(religion);
  if (marital) tags.push(marital);

  const lookingFor = profile.discoverySettings?.lookingFor ?? [];
  for (const item of lookingFor) {
    const label = refName(item);
    if (label) tags.push(label);
  }

  if (profile.isPremium) tags.push("Premium");

  const avatarUrl =
    profile.profilePicture?.url ??
    profile.pictures?.[0]?.url ??
    FALLBACK_AVATAR;

  return {
    displayName: name,
    age: typeof profile.age === "number" ? profile.age : null,
    avatarUrl,
    locationLabel: "",
    tags,
    completionPercent: profile.profileCompletionPercentage ?? 0,
    isPremium: Boolean(profile.isPremium),
    profileComplete: Boolean(profile.profileComplete),
    incompleteProfileStep: profile.incompleteProfileStep,
  };
}
