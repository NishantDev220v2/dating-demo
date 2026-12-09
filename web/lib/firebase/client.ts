import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getDatabase, type Database } from "firebase/database";
import {
  getAuth,
  signInWithCustomToken,
  signOut,
  type Auth,
} from "firebase/auth";
import { apiRequest } from "@/lib/api/client";
import ENDPOINTS from "@/lib/api/endpoints";
import { DEMO_MODE } from "@/lib/demo";
import { getDemoDatabase } from "./demo-rtdb";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  databaseURL:
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ?? "",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

let app: FirebaseApp;
let database: Database;
let authInstance: Auth;
let authPromise: Promise<Auth> | null = null;

function getFirebaseApp(): FirebaseApp {
  if (typeof window === "undefined") {
    throw new Error("Firebase is only available in the browser.");
  }
  if (!app) {
    app = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig);
  }
  return app;
}

export function getFirebaseAuth(): Auth {
  if (typeof window === "undefined") {
    throw new Error("Firebase Auth is only available in the browser.");
  }
  if (!authInstance) {
    authInstance = getAuth(getFirebaseApp());
  }
  return authInstance;
}

export function getFirebaseDatabase(): Database {
  // Public demo: chats go to the demo backend, never to Firebase.
  if (DEMO_MODE) return getDemoDatabase() as unknown as Database;
  if (typeof window === "undefined") {
    throw new Error("Firebase is only available in the browser.");
  }
  if (!database) {
    database = getDatabase(getFirebaseApp());
  }
  return database;
}

/**
 * Fetch a fresh Firebase custom auth token minted by the backend for the current user.
 */
export async function fetchFirebaseCustomToken(): Promise<string | null> {
  try {
    const res = await apiRequest<{ firebaseToken: string; uid: string }>(
      ENDPOINTS.FIREBASE_TOKEN,
      { auth: true }
    );
    return res.data?.firebaseToken ?? null;
  } catch (err) {
    console.warn("[Firebase Auth] Failed to fetch custom token from backend:", err);
    return null;
  }
}

/**
 * Ensure the client is securely authenticated with Firebase Realtime Database.
 *
 * Edge cases handled:
 * 1. Stale Session: If another account was previously logged in on this browser (auth.currentUser.uid !== expectedUserId),
 *    the stale session is purged via signOut() before authenticating as the current user.
 * 2. Deduplication: Concurrent calls share the same in-flight authPromise to prevent duplicate sign-ins.
 * 3. Graceful fallback: Resolves cleanly even if offline.
 *
 * @param expectedUserId Optional target MongoDB user ID to guard against stale sessions.
 * @param customToken Optional token if already acquired via login payload.
 */
export async function ensureFirebaseAuth(
  expectedUserId?: string | null,
  customToken?: string | null
): Promise<Auth | null> {
  if (typeof window === "undefined") return null;
  if (DEMO_MODE) return null;

  const auth = getFirebaseAuth();

  // If already authenticated with the correct user, return immediately
  if (auth.currentUser) {
    if (!expectedUserId || auth.currentUser.uid === String(expectedUserId)) {
      return auth;
    }
    // Stale session detected for a different user — purge immediately
    console.info(
      `[Firebase Auth] Purging stale session for uid: ${auth.currentUser.uid} (expected: ${expectedUserId})`
    );
    try {
      await signOut(auth);
    } catch (e) {
      console.warn("[Firebase Auth] Failed to sign out stale session:", e);
    }
  }

  // Deduplicate concurrent auth requests
  if (authPromise) {
    return authPromise;
  }

  authPromise = (async () => {
    try {
      const token = customToken || (await fetchFirebaseCustomToken());
      if (!token) {
        console.warn("[Firebase Auth] No custom token available; skipping Firebase sign-in");
        return auth;
      }

      await signInWithCustomToken(auth, token);
      console.info(
        `[Firebase Auth] Authenticated as ${auth.currentUser?.uid} for Realtime Database`
      );
      return auth;
    } catch (err) {
      console.error("[Firebase Auth] signInWithCustomToken error:", err);
      return auth;
    } finally {
      authPromise = null;
    }
  })();

  return authPromise;
}

/**
 * Sign out of Firebase Auth to cleanly tear down RTDB connection pools upon user logout.
 */
export async function resetFirebaseAuth(): Promise<void> {
  if (typeof window === "undefined" || DEMO_MODE) return;
  try {
    const auth = getFirebaseAuth();
    if (auth.currentUser) {
      await signOut(auth);
      console.info("[Firebase Auth] Signed out cleanly");
    }
  } catch (err) {
    console.warn("[Firebase Auth] Sign out error:", err);
  }
}
