import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest, ApiError } from "@/lib/api/client";
import type { NamedRef, ProfilePicture, UserProfile } from "@/lib/api/profile";

export type DiscoverySettingOption = {
  option?: string;
  name?: string;
  _id?: string;
};

export type OtherUserDiscoverySetting = {
  lookingFor?: DiscoverySettingOption[];
  openTo?: DiscoverySettingOption[];
  languages?: DiscoverySettingOption[];
  familyPlans?: DiscoverySettingOption[];
  loveStyle?: DiscoverySettingOption[];
  pets?: DiscoverySettingOption[];
  drinking?: DiscoverySettingOption[];
  smoking?: DiscoverySettingOption[];
  interestedGender?: NamedRef;
};

export type OtherUserRecord = UserProfile & {
  _id?: string;
  pictures?: ProfilePicture[];
};

export type OtherUserProfileResponse = {
  user: OtherUserRecord;
  discoverySetting?: OtherUserDiscoverySetting | null;
};

export async function fetchOtherUserProfile(
  userId: string,
): Promise<OtherUserProfileResponse> {
  const res = await apiRequest<OtherUserProfileResponse>(
    `${ENDPOINTS.USER_BY_ID}/${encodeURIComponent(userId)}`,
    { auth: true },
  );

  if (!res.data?.user) {
    throw new ApiError("User not found.", 404);
  }

  return res.data;
}
