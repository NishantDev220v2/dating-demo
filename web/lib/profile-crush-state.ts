import type { DiscoveryUser } from "@/lib/api/discover";
import { isSameUserId } from "@/lib/hooks/use-current-user-id";
import { fetchCrushOnMe, fetchMyCrushes } from "@/lib/api/likes";

export type ProfileCrushState = {
  crushedOnMe: boolean;
  myCrush: boolean;
};

function userMatchesId(user: DiscoveryUser, userId: string): boolean {
  const id = user.id ?? user._id;
  if (!id || !userId) return false;
  return isSameUserId(id, userId);
}

async function listContainsUser(
  fetchPage: (page: number) => Promise<{ users?: DiscoveryUser[]; pagination?: { hasNextPage?: boolean } }>,
  userId: string,
): Promise<boolean> {
  let page = 1;
  for (;;) {
    const data = await fetchPage(page);
    if ((data.users ?? []).some((user) => userMatchesId(user, userId))) {
      return true;
    }
    if (!data.pagination?.hasNextPage) break;
    page += 1;
  }
  return false;
}

/** Whether the viewed user crushed on you and whether you already crushed them. */
export async function fetchProfileCrushState(
  userId: string,
): Promise<ProfileCrushState> {
  if (!userId) {
    return { crushedOnMe: false, myCrush: false };
  }

  const [myCrush, crushedOnMe] = await Promise.all([
    listContainsUser(
      (page) => fetchMyCrushes({ page, limit: 50 }),
      userId,
    ),
    listContainsUser(
      (page) => fetchCrushOnMe({ page, limit: 50 }),
      userId,
    ),
  ]);

  return { myCrush, crushedOnMe };
}
