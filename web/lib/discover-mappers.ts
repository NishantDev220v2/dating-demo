import {
  Camera,
  Cigarette,
  Heart,
  Languages,
  Music,
  PawPrint,
  Plane,
  Sparkles,
  Users,
  Wine,
  type LucideIcon,
} from "lucide-react";
import type { DiscoverInterest, DiscoverProfile } from "@/components/DiscoverSwipeStack";
import type { ChatMatchUser, DiscoveryUser } from "@/lib/api/discover";
import { getChatMessagePreview } from "@/lib/chat-message-utils";
import { resolveMatchPercentage } from "@/lib/match-percentage";

export function resolveInterestIcon(label: string): LucideIcon {
  const l = label.toLowerCase();
  if (l.includes("pet") || l.includes("dog") || l.includes("cat")) return PawPrint;
  if (l.includes("drink") || l.includes("wine") || l.includes("beer")) return Wine;
  if (l.includes("smoke") || l.includes("cigar")) return Cigarette;
  if (
    l.includes("love") ||
    l.includes("dating") ||
    l.includes("marriage") ||
    l.includes("relationship") ||
    l.includes("monogamy")
  ) {
    return Heart;
  }
  if (
    l.includes("language") ||
    l.includes("english") ||
    l.includes("spanish") ||
    l.includes("hindi") ||
    l.includes("french")
  ) {
    return Languages;
  }
  if (l.includes("family") || l.includes("kid")) return Users;
  if (l.includes("music") || l.includes("song")) return Music;
  if (l.includes("travel") || l.includes("trip")) return Plane;
  if (l.includes("photo") || l.includes("art") || l.includes("camera")) return Camera;
  return Sparkles;
}

function calcAge(dob?: string, age?: number | null): number {
  if (typeof age === "number" && !Number.isNaN(age)) return age;
  if (!dob) return 0;
  const born = new Date(dob);
  if (Number.isNaN(born.getTime())) return 0;
  const today = new Date();
  let years = today.getFullYear() - born.getFullYear();
  const m = today.getMonth() - born.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < born.getDate())) years -= 1;
  return Math.max(0, years);
}

function displayName(user: DiscoveryUser): string {
  const first = user.firstName?.trim() ?? "";
  const last = user.lastName?.trim() ?? "";
  const combined = `${first} ${last}`.trim();
  if (combined) return combined;
  if (user.fullName?.trim()) return user.fullName.trim();
  return "Member";
}

function profileTag(user: DiscoveryUser): string {
  if (user.maritalStatus && typeof user.maritalStatus === "object") {
    return user.maritalStatus.name ?? "Member";
  }
  if (user.gender && typeof user.gender === "object") {
    return user.gender.name ?? "Member";
  }
  return "Member";
}

function collectPhotoUrls(user: DiscoveryUser): string[] {
  const urls: string[] = [];
  const pp = user.profilePicture as unknown;
  if (typeof pp === "string" && pp.trim()) {
    urls.push(pp.trim());
  } else if (user.profilePicture?.url && typeof user.profilePicture.url === "string") {
    urls.push(user.profilePicture.url.trim());
  }
  if (Array.isArray(user.pictures)) {
    for (const pic of user.pictures as unknown[]) {
      const u =
        typeof pic === "string"
          ? pic.trim()
          : pic && typeof pic === "object" && "url" in pic
            ? String((pic as { url?: unknown }).url || "").trim()
            : "";
      if (u && !urls.includes(u)) urls.push(u);
    }
  }
  return urls;
}

export function mapDiscoveryUserToProfile(
  user: DiscoveryUser,
  priority = 1,
  options?: { tag?: string },
): DiscoverProfile | null {
  const id = user.id ?? user._id;
  if (!id) return null;

  const photoUrls = collectPhotoUrls(user);
  const name = displayName(user);
  const age = calcAge(user.dob, user.age);

  // Dynamic match percentage computed from backend, with graceful fallback
  const matchPercent = resolveMatchPercentage(user);

  // Real location/distance from backend API
  const location =
    user.locationText ||
    user.location ||
    (user.distance != null ? `${user.distance} km away` : "Nearby");

  // Real interests from backend API
  const rawInterests = Array.isArray(user.interests) ? user.interests : [];
  let interests: DiscoverInterest[] = rawInterests
    .filter((txt): txt is string => typeof txt === "string" && Boolean(txt.trim()))
    .map((label) => ({
      label: label.trim(),
      icon: resolveInterestIcon(label),
    }));

  // If user has not filled lifestyle options, provide tags based on their actual profile attributes
  if (interests.length === 0) {
    const fallbackTag = options?.tag ?? profileTag(user);
    if (fallbackTag && fallbackTag !== "Member") {
      interests = [{ label: fallbackTag, icon: Sparkles }];
    }
  }

  return {
    id,
    name,
    age,
    tag: options?.tag ?? profileTag(user),
    location,
    matchPercent,
    photos:
      photoUrls.length > 0
        ? photoUrls.map((src, i) => ({
            src,
            alt: `${name} photo ${i + 1}`,
          }))
        : [
            {
              src: "/images/discoverypage.png",
              alt: `${name} photo`,
            },
          ],
    interests,
  };
}

export function mapDiscoveryUsers(
  users: DiscoveryUser[],
  priority = 1,
  options?: { tag?: string },
): DiscoverProfile[] {
  return users
    .map((u) => mapDiscoveryUserToProfile(u, priority, options))
    .filter((p): p is DiscoverProfile => p != null);
}

export type DiscoverChatPreview = {
  id: string;
  chatId?: string;
  name: string;
  message: string;
  time: string;
  lastMessageAt: number;
  unread?: number;
  image: string;
  online: boolean;
};

function resolveChatPreviewId(user: ChatMatchUser): string {
  const raw = user.id ?? user._id;
  if (raw == null) return user.chatId ? `chat-${user.chatId}` : "";
  if (typeof raw === "object" && "$oid" in (raw as object)) {
    return String((raw as { $oid: string }).$oid).trim();
  }
  return String(raw).trim();
}

export function sortChatPreviewsByRecent(
  chats: DiscoverChatPreview[],
): DiscoverChatPreview[] {
  const seen = new Set<string>();
  const uniqueChats: DiscoverChatPreview[] = [];

  for (const chat of chats) {
    const key = chat.id || chat.chatId;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    uniqueChats.push(chat);
  }

  return uniqueChats.sort(
    (a, b) => (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0),
  );
}

function formatRelativeTime(timestamp?: number): string {
  if (!timestamp) return "";
  const diffMs = Date.now() - timestamp;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function resolveLastMessageText(user: ChatMatchUser): string | undefined {
  if (!user.lastMessage) return undefined;
  const preview = getChatMessagePreview({
    text: user.lastMessage.text ?? user.lastMessage.message,
    imageUrl: user.lastMessage.imageUrl,
    type: user.lastMessage.type,
  });
  return preview || undefined;
}

export function mapChatMatchToPreview(user: ChatMatchUser): DiscoverChatPreview {
  const id = resolveChatPreviewId(user);
  const name =
    user.fullName?.trim() ||
    `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() ||
    "Match";
  const lastText = resolveLastMessageText(user);

  return {
    id,
    chatId: user.chatId,
    name,
    message: lastText ?? "Start a conversation",
    time: formatRelativeTime(user.lastMessage?.timestamp),
    lastMessageAt: user.lastMessage?.timestamp ?? 0,
    image: user.profilePicture?.url ?? "/images/discoverypage.png",
    online: false,
  };
}

/** Fill missing previews from Firebase when the API omits lastMessage. */
export async function mapChatMatchToPreviewWithSync(
  user: ChatMatchUser,
  fetchLastMessage: (
    chatId: string,
    peerPublicKey?: string | null,
    peerKeyHistory?: Array<{
      keyId?: string | null;
      publicKey?: string | null;
    }> | null,
  ) => Promise<{ text: string; timestamp: number } | null>,
): Promise<DiscoverChatPreview> {
  const preview = mapChatMatchToPreview(user);
  if (resolveLastMessageText(user)) return preview;
  if (!user.chatId) return preview;

  const latest = await fetchLastMessage(
    user.chatId,
    user.e2eePublicKey,
    user.e2eePublicKeyHistory,
  ).catch(() => null);
  if (!latest?.text) return preview;

  return {
    ...preview,
    message: latest.text,
    time: formatRelativeTime(latest.timestamp),
    lastMessageAt: Math.max(preview.lastMessageAt ?? 0, latest.timestamp ?? 0),
  };
}
