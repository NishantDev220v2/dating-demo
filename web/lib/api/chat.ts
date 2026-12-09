import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest } from "@/lib/api/client";
import {
  fetchChatMatches,
  type ChatMatchesResponse,
} from "@/lib/api/discover";
import { compressChatImageFile } from "@/lib/compress-image";

export type { ChatMatchesResponse };

export { fetchChatMatches };

export type ChatMediaUpload = {
  url: string;
  publicId: string;
};

export async function uploadChatCiphertext(
  chatId: string,
  blob: Blob,
): Promise<ChatMediaUpload> {
  const formData = new FormData();
  formData.append("chatId", chatId);
  formData.append(
    "image",
    blob,
    "message.bin",
  );

  const res = await apiRequest<ChatMediaUpload>(ENDPOINTS.CHAT_MEDIA_CIPHER, {
    method: "POST",
    body: formData,
    auth: true,
  });

  if (!res.data?.url) {
    throw new Error(res.message || "Encrypted photo upload failed.");
  }

  return res.data;
}

export type E2eePublicKeyHistoryEntry = {
  keyId?: string | null;
  publicKey?: string | null;
  retiredAt?: string | null;
};

export type E2eeIdentityBackupPayload = {
  v: 1;
  keyId: string;
  publicKey: string;
  iv: string;
  ct: string;
};

export type E2eeIdentityResponse = {
  backupSecret: string;
  keyId?: string | null;
  e2eePublicKey?: string | null;
  history?: E2eePublicKeyHistoryEntry[];
  backup?: E2eeIdentityBackupPayload | null;
};

export async function publishE2eePublicKey(
  publicKey: JsonWebKey,
  keyId?: string,
): Promise<void> {
  await apiRequest(ENDPOINTS.PROFILE_E2EE_KEY, {
    method: "PUT",
    auth: true,
    body: JSON.stringify({ publicKey, keyId }),
  });
}

export async function fetchE2eeIdentity(): Promise<E2eeIdentityResponse> {
  const res = await apiRequest<E2eeIdentityResponse>(
    ENDPOINTS.PROFILE_E2EE_IDENTITY,
    { auth: true },
  );
  if (!res.data?.backupSecret) {
    throw new Error(res.message || "Failed to load E2E identity");
  }
  return res.data;
}

export async function putE2eeIdentityBackup(
  backup: E2eeIdentityBackupPayload,
): Promise<void> {
  await apiRequest(ENDPOINTS.PROFILE_E2EE_IDENTITY_BACKUP, {
    method: "PUT",
    auth: true,
    body: JSON.stringify({ backup }),
  });
}

/** Clears server E2E key + backup so the next sync can mint a fresh shared identity. */
export async function resetE2eeIdentityRemote(): Promise<void> {
  await apiRequest(ENDPOINTS.PROFILE_E2EE_IDENTITY_RESET, {
    method: "POST",
    auth: true,
  });
}

export async function uploadChatImage(
  chatId: string,
  file: File,
): Promise<ChatMediaUpload> {
  const prepared = await compressChatImageFile(file);

  const formData = new FormData();
  formData.append("chatId", chatId);
  formData.append("image", prepared);

  const res = await apiRequest<ChatMediaUpload>(ENDPOINTS.CHAT_MEDIA, {
    method: "POST",
    body: formData,
    auth: true,
  });

  if (!res.data?.url) {
    throw new Error(res.message || "Image upload failed.");
  }

  return res.data;
}

export type DateIdea = {
  theme: string;
  description: string;
  why: string;
};

export type OutfitSuggestion = {
  occasion: string;
  suggestion: string;
  vibe: string;
};

export type PlaylistTheme = {
  theme: string;
  description: string;
};

export type AiDateSuggestions = {
  dateIdeas?: DateIdea[];
  conversationTopics?: string[];
  playlistThemes?: PlaylistTheme[];
  outfitSuggestions?: OutfitSuggestion[];
  overallVibe?: string;
};

export type AiDateSuggestionsResponse = {
  users?: {
    user1?: { id: string; name: string; location?: string };
    user2?: { id: string; name: string; location?: string };
  };
  locationProximity?: string;
  weather?: { category?: string; description?: string };
  suggestions?: AiDateSuggestions;
  metadata?: { generatedAt?: string; tokensUsed?: number };
};

export async function fetchAiDateSuggestions(
  matchedUserId: string,
  weatherCategory?: string,
): Promise<AiDateSuggestionsResponse> {
  const query = weatherCategory
    ? `?weatherCategory=${encodeURIComponent(weatherCategory)}`
    : "";
  const res = await apiRequest<AiDateSuggestionsResponse>(
    `${ENDPOINTS.AI_SUGGESTIONS_MATCH}/${matchedUserId}${query}`,
    { auth: true },
  );
  return res.data ?? {};
}
