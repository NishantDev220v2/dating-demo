import type { AuthUser } from "@/lib/auth-session";

export type RefOption = { _id: string; name?: string; option?: string };

export function formatDobForApi(day: string, month: string, year: string): string {
  const dd = day.padStart(2, "0");
  const mm = month.padStart(2, "0");
  return `${mm}-${dd}-${year}`;
}

export function findOptionId(
  items: RefOption[],
  label: string,
  field: "name" | "option" = "name",
): string | null {
  const normalized = label.trim().toLowerCase();
  const match = items.find((item) => {
    const value = (field === "name" ? item.name : item.option) ?? "";
    return value.trim().toLowerCase() === normalized;
  });
  return match?._id ?? null;
}

/** Fuzzy match for discovery / marital labels in the web UI */
export function findOptionIdFuzzy(
  items: RefOption[],
  label: string,
  field: "name" | "option" = "option",
): string | null {
  const exact = findOptionId(items, label, field);
  if (exact) return exact;

  const normalized = label.trim().toLowerCase();
  const match = items.find((item) => {
    const value = ((field === "name" ? item.name : item.option) ?? "").toLowerCase();
    return (
      value.includes(normalized) ||
      normalized.includes(value) ||
      value.replace(/[^a-z0-9]/g, "") === normalized.replace(/[^a-z0-9]/g, "")
    );
  });
  return match?._id ?? null;
}

const GENDER_UI_TO_API: Record<string, string[]> = {
  woman: ["woman", "women", "female"],
  man: ["man", "men", "male"],
  "non-binary": ["non-binary", "nonbinary", "non binary"],
  other: ["other", "everyone"],
};

export function mapUiGenderToId(
  genders: RefOption[],
  uiValue: string,
): string | null {
  const aliases = GENDER_UI_TO_API[uiValue.toLowerCase()] ?? [uiValue];
  for (const alias of aliases) {
    const id = findOptionIdFuzzy(genders, alias, "name");
    if (id) return id;
  }
  return findOptionIdFuzzy(genders, uiValue, "name");
}

const LOOKING_UI_TO_API: Record<string, string> = {
  "casual dating": "Casual dating",
  friendship: "Friendship",
  "long-term": "Long-term relationship",
  marriage: "Marriage",
  open: "Open relationship",
  "short-term fun": "Short-term fun",
};

export function mapUiLookingForToId(
  options: RefOption[],
  uiTitle: string,
): string | null {
  const apiLabel =
    LOOKING_UI_TO_API[uiTitle.trim().toLowerCase()] ?? uiTitle;
  return findOptionIdFuzzy(options, apiLabel, "option");
}

export function mergeAuthUser(
  current: AuthUser | null,
  patch: Partial<AuthUser>,
): AuthUser {
  return { ...(current ?? { id: "" }), ...patch } as AuthUser;
}
