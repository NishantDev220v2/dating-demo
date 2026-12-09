import { E2EE_CHAT_ENABLED } from "@/lib/env/public";

/** Writes ciphertext only when NEXT_PUBLIC_E2EE_CHAT=1. Dual-read of envelopes always runs. */
export function isE2eeChatEnabled(): boolean {
  return E2EE_CHAT_ENABLED;
}
