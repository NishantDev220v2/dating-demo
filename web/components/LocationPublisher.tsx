"use client";

import { useSyncLocation } from "@/lib/hooks/use-sync-location";

/** Mount inside authenticated app shell to keep physical GPS location in sync. */
export default function LocationPublisher() {
  useSyncLocation();
  return null;
}
