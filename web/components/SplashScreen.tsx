"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AmouraMarkSvg } from "@/components/AppLogo";
import HeroSection from "@/components/HeroSection";
import HeroSectionMobile from "@/components/HeroSectionMobile";
import { resolveSplashDiscoverPath } from "@/lib/auth-entry";

export default function SplashScreen() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const destination = await resolveSplashDiscoverPath();
        if (cancelled) return;

        if (destination) {
          router.replace(destination);
          return;
        }
      } catch {
        // Auth check failed (network error, API down) — show the hero
      }

      if (!cancelled) setChecking(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [router]);

  if (checking) {
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-3 bg-[#14100E] text-[#FBF8F3]">
        <AmouraMarkSvg className="h-10 w-10 animate-pulse" accentColor="#FB923C" ochreColor="#FBA92A" />
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#FBF8F3]/65">Loading…</p>
      </main>
    );
  }

  return (
    <main>
      <div className="hidden md:block">
        <HeroSection />
      </div>
      <div className="block md:hidden">
        <HeroSectionMobile />
      </div>
    </main>
  );
}
