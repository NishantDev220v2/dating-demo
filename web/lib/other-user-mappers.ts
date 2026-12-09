import type {
  DiscoverySettingOption,
  OtherUserDiscoverySetting,
  OtherUserRecord,
} from "@/lib/api/users";
import type { NamedRef } from "@/lib/api/profile";

const FALLBACK_AVATAR = "/images/discoverypage.png";

export type OtherUserProfileView = {
  id: string;
  displayName: string;
  age: number | null;
  avatarUrl: string;
  tags: string[];
  photos: string[];
  profileComplete: boolean;
  sections: Array<{ title: string; items: string[] }>;
};

function refName(ref?: NamedRef): string | undefined {
  if (!ref) return undefined;
  if (typeof ref === "string") return ref;
  return ref.name?.trim() || undefined;
}

function optionLabels(
  items?: DiscoverySettingOption[] | NamedRef[] | null,
): string[] {
  if (!items?.length) return [];
  const labels = items
    .map((item) => {
      if (!item) return "";
      if (typeof item === "string") return item;
      if ("option" in item && item.option) return item.option;
      if ("name" in item && item.name) return item.name;
      return "";
    })
    .filter(Boolean);

  return [...new Set(labels)];
}

function buildSections(
  settings?: OtherUserDiscoverySetting | null,
): OtherUserProfileView["sections"] {
  if (!settings) return [];

  const sections: OtherUserProfileView["sections"] = [];

  const relationship = [
    ...optionLabels(settings.lookingFor),
    ...optionLabels(settings.openTo),
  ];
  if (relationship.length > 0) {
    sections.push({ title: "Relationship goals", items: relationship });
  }

  const loveStyle = optionLabels(settings.loveStyle);
  if (loveStyle.length > 0) {
    sections.push({ title: "Love style", items: loveStyle });
  }

  const basic = [
    ...optionLabels(settings.languages),
    ...optionLabels(settings.familyPlans),
  ];
  if (basic.length > 0) {
    sections.push({ title: "Basics", items: basic });
  }

  const lifestyle = [
    ...optionLabels(settings.pets),
    ...optionLabels(settings.drinking),
    ...optionLabels(settings.smoking),
  ];
  if (lifestyle.length > 0) {
    sections.push({ title: "Lifestyle", items: lifestyle });
  }

  const interested = refName(settings.interestedGender);
  if (interested) {
    sections.push({ title: "Interested in", items: [interested] });
  }

  return sections;
}

export function mapOtherUserToView(
  user: OtherUserRecord,
  discoverySetting?: OtherUserDiscoverySetting | null,
): OtherUserProfileView {
  const id = user.id ?? user._id ?? "";
  const first = user.firstName?.trim() ?? "";
  const last = user.lastName?.trim() ?? "";
  const displayName =
    `${first} ${last}`.trim() || user.fullName?.trim() || "Member";

  const tags: string[] = [];
  const gender = refName(user.gender);
  const religion = refName(user.religion);
  const marital = refName(user.maritalStatus);
  if (gender) tags.push(gender);
  if (religion) tags.push(religion);
  if (marital) tags.push(marital);

  const avatarUrl =
    user.profilePicture?.url ?? user.pictures?.[0]?.url ?? FALLBACK_AVATAR;

  const photos = (user.pictures ?? [])
    .map((p) => p.url?.trim())
    .filter((url): url is string => Boolean(url));

  const uniquePhotos = Array.from(
    new Set(avatarUrl.startsWith("http") ? [avatarUrl, ...photos] : photos),
  );

  return {
    id,
    displayName,
    age: typeof user.age === "number" ? user.age : null,
    avatarUrl,
    tags,
    photos: uniquePhotos.length > 0 ? uniquePhotos : [avatarUrl],
    profileComplete: Boolean(user.profileComplete),
    sections: buildSections(discoverySetting),
  };
}
