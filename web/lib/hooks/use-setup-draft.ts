"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// --- Draft key ---

export const SETUP_DRAFT_KEY = "eb_setup_draft";

// --- Types ---

export type DobDraft = { day: string; month: string; year: string };

export type SetupDraft = {
  step1?: {
    firstName?: string;
    lastName?: string;
    dob?: DobDraft;
    gender?: string;
  };
  step2?: {
    maritalStatus?: string | null;
  };
  step4?: {
    interestedGender?: string | null;
  };
  step5?: {
    lookingFor?: string[];
  };
  step6?: {
    photoDataUrls?: (string | null)[];
  };
};

// --- Helpers ---

function readDraft(): SetupDraft {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SETUP_DRAFT_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SetupDraft;
  } catch {
    return {};
  }
}

function writeDraft(draft: SetupDraft): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SETUP_DRAFT_KEY, JSON.stringify(draft));
  } catch {}
}

/** Permanently wipe the setup draft (call after step 7 succeeds). */
export function clearSetupDraft(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SETUP_DRAFT_KEY);
  } catch {}
}

// --- Hook ---

export function useSetupDraft(): [SetupDraft, (patch: Partial<SetupDraft>) => void] {
  const [draft, setDraft] = useState<SetupDraft>(() => readDraft());
  const draftRef = useRef<SetupDraft>(draft);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  useEffect(() => {
    const initial = readDraft();
    setDraft(initial);
    draftRef.current = initial;
  }, []);

  const patchDraft = useCallback((patch: Partial<SetupDraft>) => {
    const base = draftRef.current;
    const next: SetupDraft = { ...base };
    for (const key of Object.keys(patch) as (keyof SetupDraft)[]) {
      const prev = base[key] as Record<string, unknown> | undefined;
      const incoming = patch[key] as Record<string, unknown> | undefined;
      if (prev && incoming && typeof prev === "object" && typeof incoming === "object") {
        (next as Record<string, unknown>)[key] = { ...prev, ...incoming };
      } else {
        (next as Record<string, unknown>)[key] = incoming;
      }
    }
    draftRef.current = next;
    writeDraft(next);
    setDraft(next);
  }, []);

  return [draft, patchDraft];
}

// --- Utility: convert base64 data URL back to File ---

export function dataUrlToFile(dataUrl: string, filename = "photo.jpg"): File {
  const [header, base64] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)?.[1] ?? "image/jpeg";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new File([bytes], filename, { type: mime });
}

export function fileToDataUrl(file: File | Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}
