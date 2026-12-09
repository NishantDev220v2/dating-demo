import type { DiscoverySettingRecord } from "@/lib/api/discovery-settings";
import type { RefOption } from "@/lib/setup-utils";

export function optionLabel(option: RefOption): string {
  return (option.option ?? option.name ?? "").trim();
}

export function optionId(option: RefOption): string {
  return option._id ?? "";
}

export function labelsFromIds(
  ids: string[],
  options: RefOption[],
): string {
  if (!ids.length) return "Select";
  const labels = ids
    .map((id) => {
      const match = options.find((o) => o._id === id);
      return match ? optionLabel(match) : "";
    })
    .filter(Boolean);
  return labels.length ? labels.join(", ") : "Select";
}

export function idsFromPopulated(
  value?: RefOption[] | null,
): string[] {
  if (!value?.length) return [];
  return value.map((v) => v._id).filter((id): id is string => Boolean(id));
}

export function buildOptionMapFromSettings(
  settings: DiscoverySettingRecord,
): Record<string, string[]> {
  return {
    lookingFor: idsFromPopulated(settings.lookingFor),
    openTo: idsFromPopulated(settings.openTo),
    languages: idsFromPopulated(settings.languages),
    familyPlans: idsFromPopulated(settings.familyPlans),
    loveStyle: idsFromPopulated(settings.loveStyle),
    pets: idsFromPopulated(settings.pets),
    drinking: idsFromPopulated(settings.drinking),
    smoking: idsFromPopulated(settings.smoking),
  };
}

export function interestedGenderFromSettings(
  settings: DiscoverySettingRecord,
): { id: string; name: string } | null {
  const g = settings.interestedGender;
  if (!g) return null;
  if (typeof g === "string") return { id: g, name: "" };
  if (g._id) {
    return { id: g._id, name: g.name?.trim() || "Selected" };
  }
  return null;
}
