import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest, ApiError } from "@/lib/api/client";
import { updateAuthUser } from "@/lib/auth-session";
import type {
  IceBreakerSet,
  IceBreakerSubmitPayload,
} from "@/lib/ice-breaker-types";

/** GET /ice-breaker/random — same as mobile fetchRandomIceBreaker */
export async function fetchRandomIceBreakerSet(): Promise<IceBreakerSet> {
  const res = await apiRequest<IceBreakerSet>(ENDPOINTS.ICE_BREAKER_RANDOM, {
    auth: true,
  });
  if (!res.data?._id) {
    throw new ApiError("No ice breaker set available.", 404);
  }
  return res.data;
}

/** POST /ice-breaker/play — saves discovery prefs + marks game played */
export async function submitIceBreakerAnswers(
  payload: IceBreakerSubmitPayload,
): Promise<void> {
  await apiRequest<unknown>(ENDPOINTS.ICE_BREAKER_PLAY, {
    method: "POST",
    body: JSON.stringify(payload),
    auth: true,
  });

  updateAuthUser({
    hasVisitedIceBreaker: true,
    hasPlayedIceBreaker: true,
  });
}

/** PATCH /ice-breaker/dismiss — first-time modal dismissed without playing */
export async function dismissIceBreaker(): Promise<void> {
  await apiRequest<unknown>(ENDPOINTS.ICE_BREAKER_DISMISS, {
    method: "PATCH",
    auth: true,
  });

  updateAuthUser({
    hasVisitedIceBreaker: true,
  });
}
