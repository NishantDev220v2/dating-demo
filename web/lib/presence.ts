/** Firebase RTDB presence: /presence/{userId} */

export type UserPresence = {
  online?: boolean;
  lastSeen?: number;
};

/** Consider online if flag is true and heartbeat is recent. */
export const PRESENCE_STALE_MS = 5 * 60 * 1000;

export function isUserOnline(presence: UserPresence | null | undefined): boolean {
  if (!presence?.online) return false;
  const lastSeen = presence.lastSeen ?? 0;
  if (!lastSeen) return true;
  return Date.now() - lastSeen < PRESENCE_STALE_MS;
}

export function presenceRefPath(userId: string): string {
  return `presence/${userId}`;
}
