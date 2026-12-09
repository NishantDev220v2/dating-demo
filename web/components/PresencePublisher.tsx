"use client";

import { usePublishPresence } from "@/lib/hooks/use-publish-presence";

/** Mount inside authenticated app shell to broadcast online status. */
export default function PresencePublisher() {
  usePublishPresence();
  return null;
}
