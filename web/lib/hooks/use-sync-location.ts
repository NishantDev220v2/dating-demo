"use client";

import { useEffect, useRef, useCallback } from "react";
import { syncUserLocation } from "@/lib/api/profile";
import { DEMO_MODE } from "@/lib/demo";

export const LOCATION_UPDATED_EVENT = "everbond:location-updated";

interface Coords {
  lng: number;
  lat: number;
}

function calculateDistanceKm(c1: Coords, c2: Coords): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(c2.lat - c1.lat);
  const dLng = toRad(c2.lng - c1.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(c1.lat)) *
      Math.cos(toRad(c2.lat)) *
      Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Returns current GPS position as a Promise with an explicit timeout.
 * Rejects cleanly on timeout or denial.
 */
export function getBrowserCoordinates(
  timeoutMs = 6000,
): Promise<{ longitude: number; latitude: number }> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !navigator?.geolocation) {
      return reject(new Error("Geolocation not supported"));
    }
    // Public demo: never read or send a visitor's real location; demo members all live in New York.
    if (DEMO_MODE) return reject(new Error("Location is off in the demo"));

    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error("Geolocation timed out"));
      }
    }, timeoutMs);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve({
            longitude: pos.coords.longitude,
            latitude: pos.coords.latitude,
          });
        }
      },
      (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          reject(err);
        }
      },
      {
        enableHighAccuracy: true,
        timeout: timeoutMs,
        maximumAge: 60000, // Reuse fresh fix within 1 min
      },
    );
  });
}

/**
 * Hook to keep user's backend coordinates in sync with current physical location.
 * - Always syncs on cold launch.
 * - Throttles tab return / focus to 10 minutes or >200m movement.
 */
export function useSyncLocation() {
  const lastSyncRef = useRef<{ coords: Coords; time: number } | null>(null);
  const isSyncingRef = useRef(false);

  const sync = useCallback(async (force = false) => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;

    try {
      const { longitude, latitude } = await getBrowserCoordinates(6000);
      const now = Date.now();
      const currentCoords: Coords = { lng: longitude, lat: latitude };

      if (!force && lastSyncRef.current) {
        const elapsed = now - lastSyncRef.current.time;
        const distKm = calculateDistanceKm(lastSyncRef.current.coords, currentCoords);
        // Throttle if less than 10 minutes AND shifted less than 200 meters (0.2 km)
        if (elapsed < 10 * 60 * 1000 && distKm < 0.2) {
          return;
        }
      }

      await syncUserLocation({ longitude, latitude });
      lastSyncRef.current = { coords: currentCoords, time: now };

      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(LOCATION_UPDATED_EVENT, {
            detail: { longitude, latitude },
          }),
        );
      }
    } catch {
      // Graceful fallback: permission denied, timed out, or offline.
    } finally {
      isSyncingRef.current = false;
    }
  }, []);

  useEffect(() => {
    // Initial sync on app open / mount
    void sync(true);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void sync(false);
      }
    };

    const onFocus = () => {
      void sync(false);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", onFocus);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", onFocus);
    };
  }, [sync]);

  return { syncNow: () => sync(true) };
}
