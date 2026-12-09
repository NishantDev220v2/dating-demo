import ENDPOINTS from "@/lib/api/endpoints";
import {
  apiRequest,
  ApiError,
  extractApiErrorMessage,
} from "@/lib/api/client";
import type { AuthUser } from "@/lib/auth-session";
import { updateAuthUser } from "@/lib/auth-session";
import { uploadImageToCloudinary } from "@/lib/cloudinary-upload";

export type NamedRef = { _id?: string; name?: string } | string;

export type ProfilePicture = {
  id?: string;
  _id?: string;
  url?: string;
  publicId?: string;
  type?: string;
};

export function getProfilePictureId(picture: ProfilePicture): string | null {
  const id = picture.id ?? picture._id;
  return id ? String(id) : null;
}

/** Count gallery photos that include a URL (used for UI + upload verification). */
export function countProfilePicturesWithUrl(
  pictures?: ProfilePicture[] | null,
): number {
  return (pictures ?? []).filter((p) => Boolean(p?.url?.trim())).length;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const PROFILE_UPDATED_MESSAGE = /profile updated successfully/i;

/** Backend PUT /profile/update returns 200 + message but omits `success: true`. */
function isLegacyProfileUpdateSuccess(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 200 &&
    PROFILE_UPDATED_MESSAGE.test(error.message)
  );
}

async function putProfileUpdate(body: FormData | { pictures: ProfilePicture[] }): Promise<void> {
  try {
    await apiRequest<unknown>(ENDPOINTS.PROFILE_UPDATE, {
      method: "PUT",
      body: body instanceof FormData ? body : JSON.stringify(body),
      auth: true,
    });
  } catch (error) {
    if (!isLegacyProfileUpdateSuccess(error)) {
      throw error;
    }
  }
}

export type UserProfile = {
  id: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phoneNumber?: string;
  dob?: string;
  age?: number;
  gender?: NamedRef;
  maritalStatus?: NamedRef;
  religion?: NamedRef;
  location?: {
    type?: string;
    coordinates?: number[];
  };
  pictures?: ProfilePicture[];
  profilePicture?: { url?: string } | null;
  isPremium?: boolean;
  discoverySettings?: {
    lookingFor?: NamedRef[];
    interestedGender?: NamedRef;
    discoveryRadius?: number;
  };
  profileComplete?: boolean;
  incompleteProfileStep?: number;
  profileCompletionPercentage?: number;
  pushNotificationsEnabled?: boolean;
  hasVisitedIceBreaker?: boolean;
  hasPlayedIceBreaker?: boolean;
  guidedTourCompleted?: boolean;
};

function persistUserFromResponse(data: AuthUser | null | undefined) {
  if (!data) return;
  updateAuthUser({
    profileComplete: data.profileComplete,
    incompleteProfileStep: data.incompleteProfileStep,
    profileCompletionPercentage: data.profileCompletionPercentage,
    email: data.email ?? undefined,
    phoneNumber: data.phoneNumber,
    hasVisitedIceBreaker: data.hasVisitedIceBreaker,
    hasPlayedIceBreaker: data.hasPlayedIceBreaker,
    guidedTourCompleted: data.guidedTourCompleted,
  });
}

export async function completeProfileStep1(body: {
  firstName: string;
  lastName: string;
  email?: string;
  dob: string;
  gender: string;
}) {
  const res = await apiRequest<AuthUser>(ENDPOINTS.PROFILE_STEP_1, {
    method: "POST",
    body: JSON.stringify(body),
    auth: true,
  });
  persistUserFromResponse(res.data ?? undefined);
  return res.data;
}

export async function completeProfileStep2(body: { maritalStatus: string }) {
  const res = await apiRequest<AuthUser>(ENDPOINTS.PROFILE_STEP_2, {
    method: "POST",
    body: JSON.stringify(body),
    auth: true,
  });
  persistUserFromResponse(res.data ?? undefined);
  return res.data;
}

export async function completeProfileStep3(body: { religion: string }) {
  const res = await apiRequest<AuthUser>(ENDPOINTS.PROFILE_STEP_3, {
    method: "POST",
    body: JSON.stringify(body),
    auth: true,
  });
  persistUserFromResponse(res.data ?? undefined);
  return res.data;
}

export async function completeProfileStep4(body: { interestedGender: string }) {
  const res = await apiRequest<AuthUser>(ENDPOINTS.PROFILE_STEP_4, {
    method: "POST",
    body: JSON.stringify(body),
    auth: true,
  });
  persistUserFromResponse(res.data ?? undefined);
  return res.data;
}

export async function completeProfileStep5(body: { lookingFor: string[] }) {
  const res = await apiRequest<AuthUser>(ENDPOINTS.PROFILE_STEP_5, {
    method: "POST",
    body: JSON.stringify(body),
    auth: true,
  });
  persistUserFromResponse(res.data ?? undefined);
  return res.data;
}

/** Upload to Cloudinary from the browser, then save metadata via the API (avoids Vercel body limits). */
export async function completeProfileStep6(files: File[]) {
  let lastUser: AuthUser | undefined;

  for (const file of files) {
    const picture = await uploadImageToCloudinary(file, "gallery");
    const res = await apiRequest<AuthUser>(ENDPOINTS.PROFILE_STEP_6, {
      method: "POST",
      body: JSON.stringify({ pictures: [picture] }),
      auth: true,
    });
    lastUser = res.data ?? undefined;
    persistUserFromResponse(lastUser);
  }

  if (!lastUser) {
    throw new ApiError("Upload failed.", 500);
  }

  return lastUser;
}

export async function completeProfileStep7(body: {
  longitude: number;
  latitude: number;
}) {
  const res = await apiRequest<AuthUser>(ENDPOINTS.PROFILE_STEP_7, {
    method: "POST",
    body: JSON.stringify({
      longitude: String(body.longitude),
      latitude: String(body.latitude),
    }),
    auth: true,
  });
  persistUserFromResponse(res.data ?? undefined);
  return res.data;
}

/**
 * POST /profile/location — Sync real-time GPS coordinates on app open/resume.
 */
export async function syncUserLocation(body: {
  longitude: number;
  latitude: number;
}) {
  const res = await apiRequest<{
    location: { type: "Point"; coordinates: [number, number] };
    profileComplete?: boolean;
    incompleteProfileStep?: number | null;
  }>(ENDPOINTS.PROFILE_LOCATION, {
    method: "POST",
    body: JSON.stringify({
      longitude: body.longitude,
      latitude: body.latitude,
    }),
    auth: true,
  });
  return res.data;
}


/** GET /profile/get — full profile (mobile getProfile) */
export async function fetchUserProfile(opts?: {
  /** Unique query avoids cached responses right after uploads (proxies/CDN/browsers). */
  noCache?: boolean;
}): Promise<UserProfile> {
  const suffix = opts?.noCache
    ? `?_cb=${encodeURIComponent(Date.now().toString())}`
    : "";
  const res = await apiRequest<UserProfile>(`${ENDPOINTS.PROFILE_GET}${suffix}`, {
    auth: true,
  });
  const profile = res.data;
  if (!profile) {
    throw new ApiError("Profile not found.", 404);
  }

  updateAuthUser({
    profileComplete: profile.profileComplete,
    incompleteProfileStep: profile.incompleteProfileStep,
    profileCompletionPercentage: profile.profileCompletionPercentage,
    email: profile.email,
    phoneNumber: profile.phoneNumber,
    hasVisitedIceBreaker: profile.hasVisitedIceBreaker,
    hasPlayedIceBreaker: profile.hasPlayedIceBreaker,
    guidedTourCompleted: profile.guidedTourCompleted,
  });

  return profile;
}

/** PATCH /profile/guided-tour/complete — mark first-time Driver.js tour done */
export async function completeGuidedTour(): Promise<void> {
  await apiRequest<{ guidedTourCompleted: boolean }>(
    ENDPOINTS.PROFILE_GUIDED_TOUR_COMPLETE,
    { method: "PATCH", auth: true },
  );
  updateAuthUser({ guidedTourCompleted: true });
}

/** PATCH /profile/guided-tour/reset — allow the tour to run again */
export async function resetGuidedTour(): Promise<void> {
  await apiRequest<{ guidedTourCompleted: boolean }>(
    ENDPOINTS.PROFILE_GUIDED_TOUR_RESET,
    { method: "PATCH", auth: true },
  );
  updateAuthUser({ guidedTourCompleted: false });
}

/** PUT /profile/update — same multipart fields as mobile updateProfile */
export async function updateUserProfile(body: {
  firstName: string;
  lastName: string;
  dob: string;
  gender: string;
}): Promise<UserProfile> {
  const formData = new FormData();
  formData.append("firstName", body.firstName.trim());
  formData.append("lastName", body.lastName.trim());
  formData.append("dob", body.dob);
  formData.append("gender", body.gender);

  await putProfileUpdate(formData);
  const profile = await fetchUserProfile({ noCache: true });
  updateAuthUser({
    profileComplete: profile.profileComplete,
    incompleteProfileStep: profile.incompleteProfileStep,
    profileCompletionPercentage: profile.profileCompletionPercentage,
    email: profile.email,
    phoneNumber: profile.phoneNumber,
  });

  return profile;
}

/** PUT /profile/update — append gallery photos (mobile updateProfile profileImages) */
export async function uploadProfileGalleryPictures(
  files: File[],
  opts?: {
    /** Photos already on the server before this batch (enables stale-read refetch). */
    serverPictureCountBeforeUpload?: number;
  },
): Promise<UserProfile> {
  if (files.length === 0) {
    throw new ApiError("Please select at least one photo.", 400);
  }

  for (const file of files) {
    const picture = await uploadImageToCloudinary(file, "gallery");
    await putProfileUpdate({ pictures: [picture] });
  }

  const expectedTotal =
    opts?.serverPictureCountBeforeUpload != null
      ? Math.min(6, opts.serverPictureCountBeforeUpload + files.length)
      : null;

  await delay(200);
  let profile = await fetchUserProfile({ noCache: true });

  if (expectedTotal != null) {
    let n = countProfilePicturesWithUrl(profile.pictures);
    if (n < expectedTotal) {
      await delay(550);
      profile = await fetchUserProfile({ noCache: true });
      n = countProfilePicturesWithUrl(profile.pictures);
      if (n < expectedTotal) {
        await delay(700);
        profile = await fetchUserProfile({ noCache: true });
      }
    }
  }

  return profile;
}

/** DELETE /profile/picture/:id — remove one gallery photo */
export async function deleteProfileGalleryPicture(
  pictureId: string,
): Promise<UserProfile> {
  await apiRequest<unknown>(
    `${ENDPOINTS.PROFILE_GALLERY_PICTURE}/${pictureId}`,
    {
      method: "DELETE",
      auth: true,
    },
  );

  return fetchUserProfile({ noCache: true });
}

/** POST /profile/profile-picture — main avatar (mobile uploadProfilePicture) */
export async function uploadUserProfilePicture(file: File): Promise<UserProfile> {
  const picture = await uploadImageToCloudinary(file, "avatar");

  const res = await apiRequest<UserProfile>(ENDPOINTS.PROFILE_PICTURE, {
    method: "POST",
    body: JSON.stringify({ profilePicture: picture }),
    auth: true,
  });

  return res.data ?? (await fetchUserProfile({ noCache: true }));
}

const PROFILE_ALREADY_DELETED_MESSAGE =
  "Your account is deleted. Please contact an administrator.";

function isLegacyDeleteSuccessMessage(message: string): boolean {
  return /account\s+delete(d)?\s+successfully/i.test(message);
}

/**
 * DELETE /profile/delete-profile
 * Backend may return 200 without `success: true`, or 403 if already soft-deleted.
 */
export async function deleteUserProfile(): Promise<void> {
  const path = ENDPOINTS.PROFILE_DELETE.replace(/^\//, "");
  const url = `/api/v1/${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method: "DELETE",
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      "Cannot reach the server. Check your connection and try again.",
      0,
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  let payload: Record<string, unknown> | null = null;
  if (contentType.includes("application/json")) {
    try {
      payload = (await response.json()) as Record<string, unknown>;
    } catch {
      payload = null;
    }
  }

  const message = extractApiErrorMessage(
    payload ?? { message: response.statusText },
  );

  if (payload?.success === true) {
    return;
  }

  if (
    response.status === 403 &&
    message === PROFILE_ALREADY_DELETED_MESSAGE
  ) {
    return;
  }

  if (response.ok && isLegacyDeleteSuccessMessage(message)) {
    return;
  }

  if (!response.ok) {
    throw new ApiError(message, response.status, payload);
  }

  throw new ApiError(message, response.status, payload);
}
