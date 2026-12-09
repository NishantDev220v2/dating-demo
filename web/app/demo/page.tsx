"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { apiRequest } from "@/lib/api/client";
import { saveAuthSession, type AuthUser } from "@/lib/auth-session";
import { DUPLE_URL } from "@/lib/demo";

/**
 * Public demo role picker: pick who you want to meet and you are signed in to a private copy with matches,
 * likes and chats already going. Server side: backend/src/demo/index.js.
 */
const ROLES = [
  { id: "women", title: "Meet women", who: "You're Jordan, new in New York" },
  { id: "men", title: "Meet men", who: "You're Alex, new in New York" },
] as const;

const TRY = [
  "Swipe through people nearby",
  "See who already likes you",
  "Chat with your matches (they reply)",
  "Try an ice-breaker game",
];

function Picker() {
  const router = useRouter();
  const preselected = useSearchParams().get("role");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function enter(role: string) {
    setBusy(role);
    setError("");
    try {
      const res = await apiRequest<{ accessToken: string; user: AuthUser }>("demo/session", {
        method: "POST",
        body: JSON.stringify({ role }),
      });
      if (!res.data) throw new Error(res.message || "Could not start the demo.");
      await saveAuthSession(res.data.accessToken, res.data.user);
      router.replace("/discover");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start the demo. Try again in a moment.");
      setBusy(null);
    }
  }

  return (
    <main className="min-h-dvh bg-[#FBF8F3] px-6 py-14 text-[#221814]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-10 flex items-center gap-3">
          <img src="/images/duple-mark.svg" alt="" width={34} height={34} />
          <span className="text-2xl font-extrabold">Duple Match</span>
        </div>
        <p className="mb-3 font-mono text-xs tracking-[0.14em] text-[#C2410C]">LIVE DEMO · NO SIGN-UP</p>
        <h1 className="mb-4 text-4xl font-extrabold leading-tight md:text-5xl">Welcome to the demo. Who do you want to meet?</h1>
        <p className="mb-6 max-w-2xl text-lg text-[#6B5B51]">
          A dating app with discovery, likes, matches, chat, events and ice-breakers. You get your own private copy with a
          couple of matches already waiting to chat.
        </p>
        <ul className="mb-8 grid gap-2 text-[15px] text-[#374151] sm:grid-cols-2">
          {TRY.map((t) => (
            <li key={t} className="flex gap-2">
              <span className="text-[#C2410C]">•</span>
              {t}
            </li>
          ))}
        </ul>
        {error && (
          <p role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
            {error}
          </p>
        )}
        <ul className="grid gap-5 sm:grid-cols-2">
          {ROLES.map((r) => (
            <li
              key={r.id}
              className={`flex flex-col rounded-2xl border bg-white p-6 ${preselected === r.id ? "border-[#C2410C] ring-2 ring-[#C2410C]/25" : "border-[#E2D6C5]"}`}
            >
              <h2 className="text-xl font-bold">{r.title}</h2>
              <p className="mb-5 text-sm text-[#6B5B51]">{r.who}</p>
              <button
                type="button"
                onClick={() => enter(r.id)}
                disabled={busy !== null}
                className="mt-auto rounded-xl bg-[#C2410C] px-5 py-3 font-bold text-white transition-colors hover:bg-[#9A3412] disabled:opacity-60"
              >
                {busy === r.id ? "Setting up your copy…" : `Enter and ${r.title.toLowerCase()}`}
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-10 max-w-2xl text-sm text-[#6B5B51]">
          Everyone in the demo is made up and shown with an illustrated avatar. Your copy is private and deleted after two
          hours. Sign-up, payments and photo uploads are switched off. Built by{" "}
          <a className="underline" href={DUPLE_URL}>
            Duple
          </a>
          .{" "}
          <a className="font-bold text-[#C2410C] underline" href={`${DUPLE_URL}/contact`}>
            Want an app like this? Talk to us.
          </a>
        </p>
      </div>
    </main>
  );
}

export default function DemoPage() {
  return (
    <Suspense>
      <Picker />
    </Suspense>
  );
}
