"use client";

import Image from "next/image";
import Link from "next/link";
import AppLogo from "@/components/AppLogo";
import StartMatchingButton from "@/components/StartMatchingButton";
import { SUPPORT_PATH } from "@/lib/legal/routes";

export default function HeroSectionMobile() {
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#14100E] text-[#FBF8F3] flex flex-col">
      {/* Background Image */}
      <div className="absolute inset-0 z-0">
        <Image
          src="/images/amoura-splash-hero.jpg"
          alt="Duple Match sunlit courtyard café"
          fill
          priority
          className="object-cover object-[56%_center] scale-105 animate-slow-zoom"
        />
        {/* Top scrim for logo */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#14100E]/82 via-[#14100E]/20 to-transparent h-2/5" />

        {/* Bottom scrim for editorial card */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#14100E] via-[#14100E]/88 to-transparent" />
      </div>

      {/* Content Wrapper */}
      <div className="relative z-10 flex flex-col h-full items-center justify-between py-[6dvh] px-[5vw]">

        {/* Top Logo + Support */}
        <header className="flex w-full items-center justify-between animate-in slide-in-from-top-10 duration-1000">
          <AppLogo variant="lockup" tone="light" />
          <Link
            href={SUPPORT_PATH}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FBF8F3]/25 bg-[#181310]/65 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#FBF8F3] shadow-lg shadow-black/30 backdrop-blur-md transition-all duration-200 hover:bg-primary-rose"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5 opacity-90"
            >
              <path d="M2 10a8 8 0 1116 0v1.5a2.5 2.5 0 01-5 0V10a3 3 0 10-6 0v1.5a2.5 2.5 0 01-5 0V10z" />
            </svg>
            Support
          </Link>
        </header>

        {/* Main Content Area */}
        <div className="flex flex-col items-center w-full animate-in slide-in-from-bottom-10 fade-in duration-1000">

          {/* Top Text Content (Outside the card) */}
          <div className="mb-[min(4dvh,20px)] space-y-[min(1.5dvh,8px)] text-center w-full flex flex-col items-center">
            {/* Badge */}
            <div className="inline-flex items-center rounded-full border border-[#FBF8F3]/25 bg-[#181310]/45 px-[min(4vw,16px)] py-[min(1dvh,6px)] text-[min(2.5vw,11px)] font-semibold uppercase tracking-[0.25em] text-[#F5EFE6] backdrop-blur-xl">
              Find your people &amp; your plans
            </div>

            {/* Heading */}
            <h2 className="font-display tracking-tight text-[min(12.5vw,60px)] font-semibold leading-[1.04] text-[#FBF8F3] drop-shadow-xl">
              Connect. Meet.
              <br />
              <span className="italic font-normal text-[#FBA92A]">Experience.</span>
            </h2>

            {/* Subtitle */}
            <p className="mx-auto max-w-[85vw] text-[min(3.8vw,15px)] font-medium leading-relaxed text-[#F5EFE6]/85 drop-shadow-md">
              Discover meaningful connections and find events worth being part of.
            </p>
          </div>

          {/* Glass Card */}
          <div className="glass-morphism w-full max-w-[min(92vw,420px)] rounded-[min(7vw,30px)] p-[min(5vw,24px)] shadow-[0_24px_60px_-14px_rgba(12,9,7,0.7)]">
            <div className="flex flex-col items-center">
              {/* CTA Button */}
              <StartMatchingButton
                className="group relative flex w-full items-center justify-center gap-[min(2vw,8px)] rounded-full bg-brand-gradient px-[min(6vw,24px)] py-[min(2dvh,16px)] text-[min(4.5vw,18px)] font-semibold text-[#FFFDF9] shadow-[0_12px_30px_-8px_rgba(194,89,63,0.5)] active:scale-[0.98] transition duration-300 disabled:opacity-80"
              >
                <span>Start Exploring!</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-[min(5vw,20px)] w-[min(5vw,20px)] fill-[#FFFDF9] transition-transform duration-300 group-hover:scale-110"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </StartMatchingButton>

              {/* Tagline */}
              <p className="font-amoura-editorial mt-[min(2dvh,12px)] mb-2 text-[min(3.3vw,13px)] text-[#F5EFE6]/90">
                Discover events. Mark your interest. Make plans.
              </p>

              {/* Store Buttons */}
              <div className="flex w-full items-center justify-center gap-[min(3vw,12px)]">
                {/* App Store */}
                <Link
                  href="#"
                  className="flex flex-1 items-center justify-center gap-[min(2vw,10px)] rounded-[min(8vw,32px)] border border-[#FBF8F3]/18 bg-[#181310]/65 px-[min(2vw,12px)] py-[min(1.5dvh,10px)] backdrop-blur-xl transition duration-300 active:scale-95"
                >
                  <svg
                    className="h-[min(5vw,20px)] w-[min(5vw,20px)] fill-[#FBF8F3] shrink-0"
                    viewBox="0 0 384 512"
                  >
                    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 33-15.2 63.4-15.2 30.6 0 37.3 15.5 64.6 15.2 48.9-.7 90.1-81.5 103-125.2a153.9 153.9 0 0 1-37.9-26.1zm-71.1-177c22.1-26.7 36.9-64 32.8-101-31.4 1.3-69.4 20.9-92 47.1-20.6 23.6-38.6 61.8-33.8 97.4 34.7 2.7 70.9-16.8 93-43.5z" />
                  </svg>
                  <div className="text-left leading-none flex flex-col justify-center">
                    <p className="text-[min(2vw,8px)] text-[#F5EFE6]/65 mb-0.5">Download on the</p>
                    <p className="text-[min(3vw,13px)] font-bold text-[#FBF8F3] tracking-wide leading-none">App Store</p>
                  </div>
                </Link>

                {/* Google Play */}
                <Link
                  href="#"
                  className="flex flex-1 items-center justify-center gap-[min(2vw,10px)] rounded-[min(8vw,32px)] border border-[#FBF8F3]/18 bg-[#181310]/65 px-[min(2vw,12px)] py-[min(1.5dvh,10px)] backdrop-blur-xl transition duration-300 active:scale-95"
                >
                  <svg
                    className="h-[min(5vw,20px)] w-[min(5vw,20px)] fill-[#FBF8F3] shrink-0"
                    viewBox="0 0 512 512"
                  >
                    <path d="M325.3 234.3L104.6 13l280.8 161.2-60.1 60.1zM47 0C34 6.8 25.3 19.2 25.3 35.3v441.3c0 16.1 8.7 28.5 21.7 35.3l256.6-256L47 0zm425.2 225.6l-58.9-34.1-65.7 64.5 65.7 64.5 58.9-34.1c18-10.3 18-27.1 0-37.3l.1-.1zM104.6 499l220.7-221.3 60.1 60.1L104.6 499z" />
                  </svg>
                  <div className="text-left leading-none flex flex-col justify-center">
                    <p className="text-[min(2vw,8px)] text-[#F5EFE6]/65 mb-0.5">GET IT ON</p>
                    <p className="text-[min(3vw,13px)] font-bold text-[#FBF8F3] tracking-wide leading-none">Google Play</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx global>{`
        @keyframes slow-zoom {
          0% { transform: scale(1); }
          100% { transform: scale(1.15); }
        }
        .animate-slow-zoom {
          animation: slow-zoom 25s ease-in-out infinite alternate;
        }
      `}</style>
    </div>
  );
}
