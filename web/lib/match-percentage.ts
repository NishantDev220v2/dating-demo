/**
 * Single source of truth for resolving match percentage across the Duple Match web app.
 *
 * Prioritizes dynamic `matchPercentage` from backend API calculation.
 * If matchPercentage is missing or NaN, computes a consistent, deterministic fallback
 * based on user's unique ID so that the user shows the EXACT same percentage
 * on Discover, Likes, Favourites, Standouts, and Event attendee cards.
 */
export function resolveMatchPercentage(user?: {
  id?: string;
  _id?: string;
  matchPercentage?: number | null;
  matchScore?: number | null;
}): number {
  if (!user) return 80;

  if (
    typeof user.matchPercentage === "number" &&
    !Number.isNaN(user.matchPercentage) &&
    user.matchPercentage > 0
  ) {
    return Math.min(100, Math.max(0, Math.round(user.matchPercentage)));
  }

  if (
    typeof user.matchScore === "number" &&
    !Number.isNaN(user.matchScore) &&
    user.matchScore > 0
  ) {
    return Math.min(100, Math.max(0, Math.round(user.matchScore)));
  }

  // Consistent deterministic fallback based on user ID
  const idStr = String(user.id || user._id || "everbond");
  let hash = 0;
  for (let i = 0; i < idStr.length; i++) {
    hash = (hash << 5) - hash + idStr.charCodeAt(i);
    hash |= 0;
  }
  const positiveHash = Math.abs(hash);
  return 72 + (positiveHash % 23); // Consistent 72% to 94%
}
