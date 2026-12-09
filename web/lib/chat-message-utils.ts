import type { ChatMessage } from "@/lib/hooks/use-chat-messages";
import { isE2eeEnvelope } from "@/lib/e2ee/envelope";

export type FirebaseChatMessage = {
  text?: string;
  imageUrl?: string;
  type?: "text" | "image" | "e2ee";
  senderId?: string;
  timestamp?: number;
  v?: number;
  alg?: string;
  iv?: string;
  ct?: string;
  peerKid?: string;
  senderKid?: string;
};

export function parseChatMessageEntry(
  id: string,
  entry: FirebaseChatMessage,
): ChatMessage | null {
  if (isE2eeEnvelope(entry)) {
    if (!entry.senderId) return null;
    return {
      id,
      text: "",
      type: "text",
      senderId: entry.senderId,
      timestamp: entry.timestamp ?? 0,
      encrypted: true,
      pendingDecrypt: true,
    };
  }

  const imageUrl = entry.imageUrl?.trim();
  const text = entry.text?.trim() ?? "";
  const hasImage = Boolean(imageUrl);
  const hasText = Boolean(text);

  if (!hasImage && !hasText) return null;
  if (!entry.senderId) return null;

  return {
    id,
    text,
    imageUrl: imageUrl || undefined,
    type: hasImage ? "image" : "text",
    senderId: entry.senderId,
    timestamp: entry.timestamp ?? 0,
  };
}

export function getChatMessagePreview(
  entry: Pick<FirebaseChatMessage, "text" | "imageUrl" | "type" | "ct"> & {
    encryptedImage?: unknown;
    decryptFailed?: boolean;
    encrypted?: boolean;
    pendingDecrypt?: boolean;
  },
): string {
  if (entry.decryptFailed) return "Unable to decrypt this message";
  if (entry.encryptedImage) return "Photo";
  if (entry.type === "e2ee" || entry.pendingDecrypt) return "Encrypted message";
  if (entry.encrypted && !entry.text?.trim()) return "Encrypted message";
  if (entry.imageUrl || entry.type === "image") return "Photo";
  return entry.text?.trim() ?? "";
}

export function messageHasContent(
  entry: Pick<FirebaseChatMessage, "text" | "imageUrl" | "type" | "ct">,
): boolean {
  if (entry.type === "e2ee" || Boolean(entry.ct)) return true;
  return Boolean(entry.text?.trim() || entry.imageUrl?.trim());
}
