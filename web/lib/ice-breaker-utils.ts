import type { IceBreakerOption } from "@/lib/ice-breaker-types";

/** Mobile sends DiscoverySettingOption._id (optionReferralId), not option._id */
export function resolveOptionReferralId(
  ref: IceBreakerOption["optionReferralId"] | null | undefined,
): string {
  if (!ref) return "";
  if (typeof ref === "string") return ref.trim();
  if (typeof ref === "object") {
    const record = ref as { _id?: unknown; id?: unknown };
    const id = record._id ?? record.id;
    if (typeof id === "string" && id.trim()) return id.trim();
    if (id != null && typeof id === "object" && "toString" in (id as object)) {
      const asString = String(id);
      if (asString && asString !== "[object Object]") return asString;
    }
  }
  const asString = String(ref);
  return asString && asString !== "[object Object]" ? asString : "";
}

/** Prefer discovery referral id; fall back to option subdocument id. */
export function resolveSelectableOptionId(option: IceBreakerOption): string {
  return resolveOptionReferralId(option.optionReferralId) || option._id || "";
}

export const ICE_BREAKER_QUESTION_COUNT = 3;

export const ICE_BREAKER_MODAL_HIDDEN_KEY = "everbond_hide_icebreaker_modal";
export const ICE_BREAKER_OPEN_GAME_KEY = "everbond_open_icebreaker_game";

export function isIceBreakerModalHidden(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(ICE_BREAKER_MODAL_HIDDEN_KEY) === "1";
}

export function hideIceBreakerModalForSession(): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(ICE_BREAKER_MODAL_HIDDEN_KEY, "1");
}

export function queueIceBreakerGameOpen(): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(ICE_BREAKER_OPEN_GAME_KEY, "1");
}

export function consumeIceBreakerGameOpen(): boolean {
  if (typeof window === "undefined") return false;
  if (sessionStorage.getItem(ICE_BREAKER_OPEN_GAME_KEY) !== "1") return false;
  sessionStorage.removeItem(ICE_BREAKER_OPEN_GAME_KEY);
  return true;
}
