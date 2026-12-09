"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  EventParticipationStatus,
  EventPrivacySettings,
} from "@/lib/events/types";
import {
  fetchEventPrivacy,
  fetchMyParticipation,
  setEventParticipation,
  updateEventPrivacy,
} from "@/lib/api/events";
import { addInteraction } from "@/lib/api/discover";

const DEFAULT_PRIVACY: EventPrivacySettings = {
  publicParticipation: true,
  showInEventMatch: true,
};

export function useEventParticipation() {
  const [participation, setParticipation] = useState<
    Record<string, EventParticipationStatus>
  >({});
  const [privacy, setPrivacy] = useState<EventPrivacySettings>(DEFAULT_PRIVACY);
  const [connections, setConnections] = useState<Set<string>>(new Set());
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [participationMap, privacySettings] = await Promise.all([
          fetchMyParticipation(),
          fetchEventPrivacy(),
        ]);
        if (cancelled) return;
        setParticipation(participationMap);
        setPrivacy(privacySettings);
      } catch {
        if (!cancelled) {
          setParticipation({});
          setPrivacy(DEFAULT_PRIVACY);
        }
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const getStatus = useCallback(
    (eventId: string): EventParticipationStatus | null => {
      return participation[eventId] ?? null;
    },
    [participation]
  );

  const setStatus = useCallback(
    async (eventId: string, status: EventParticipationStatus) => {
      const previous = participation[eventId] ?? null;
      setParticipation((prev) => {
        const next = { ...prev };
        if (status === "not_interested") delete next[eventId];
        else next[eventId] = status;
        return next;
      });

      try {
        const saved = await setEventParticipation(eventId, status);
        setParticipation((prev) => {
          const next = { ...prev };
          if (!saved) delete next[eventId];
          else next[eventId] = saved;
          return next;
        });
      } catch {
        setParticipation((prev) => {
          const next = { ...prev };
          if (previous) next[eventId] = previous;
          else delete next[eventId];
          return next;
        });
        throw new Error("Failed to update participation");
      }
    },
    [participation]
  );

  const myEventIds = useCallback((): Set<string> => {
    const ids = new Set<string>();
    for (const [id, status] of Object.entries(participation)) {
      if (status === "interested" || status === "going") ids.add(id);
    }
    return ids;
  }, [participation]);

  const updatePrivacySettings = useCallback(
    async (patch: Partial<EventPrivacySettings>) => {
      const optimistic = { ...privacy, ...patch };
      setPrivacy(optimistic);
      try {
        const saved = await updateEventPrivacy(patch);
        setPrivacy(saved);
      } catch {
        setPrivacy(privacy);
        throw new Error("Failed to update privacy");
      }
    },
    [privacy]
  );

  const connectWith = useCallback(async (userId: string, eventId?: string) => {
    await addInteraction("crush", userId, eventId);
    setConnections((prev) => new Set(prev).add(userId));
  }, []);

  const isConnected = useCallback(
    (attendeeId: string, apiConnected?: boolean) =>
      apiConnected || connections.has(attendeeId),
    [connections]
  );

  return {
    hydrated,
    getStatus,
    setStatus,
    myEventIds,
    privacy,
    updatePrivacy: updatePrivacySettings,
    connectWith,
    isConnected,
  };
}
