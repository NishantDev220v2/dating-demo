"use client";

import Image from "next/image";
import Link from "next/link";
import AppLogo from "@/components/AppLogo";
import StartMatchingButton from "@/components/StartMatchingButton";
import { SUPPORT_PATH } from "@/lib/legal/routes";

export default function SplashScreen() {
  return (
    <div className="relative h-dvh overflow-hidden bg-[#14100E] text-[#FBF8F3]">
      {/* Background */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <Image
          src="/images/amoura-splash-hero.jpg"
          alt="Duple Match sunlit courtyard café"
          fill
          priority
          className="scale-105 animate-zoom object-cover object-center"
        />

        {/* Warm Espresso Scrims */}
        <div className="absolute inset-0 bg-[#14100E]/30" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#14100E]/70 via-[#14100E]/45 to-[#14100E]/92" />
      </div>

      {/* Main Content */}
      <div className="relative flex min-h-dvh flex-col overflow-y-auto px-4 py-3 md:px-8 md:py-5 lg:px-12 lg:py-6 no-scrollbar">
        {/* Header */}
        <header className="relative z-10 flex items-center justify-between gap-4">
          <AppLogo variant="lockup" tone="light" />
          <Link
            href={SUPPORT_PATH}
            className="group inline-flex items-center gap-1.5 rounded-full border border-[#FBF8F3]/25 bg-[#181310]/65 px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#FBF8F3] shadow-lg shadow-black/30 backdrop-blur-md transition-all duration-200 hover:border-secondary-coral/60 hover:bg-primary-rose md:px-5 md:text-sm"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5 opacity-90 md:h-4 md:w-4"
            >
              <path d="M2 10a8 8 0 1116 0v1.5a2.5 2.5 0 01-5 0V10a3 3 0 10-6 0v1.5a2.5 2.5 0 01-5 0V10z" />
            </svg>
            Support
          </Link>
        </header>

        {/* Hero */}
        <section className="flex flex-1 flex-col items-center justify-center overflow-hidden py-1 text-center">
          <div className="mb-3 space-y-2 lg:space-y-3">
            {/* Badge */}
            <div className="inline-flex items-center rounded-full border border-[#FBF8F3]/25 bg-[#181310]/45 px-3.5 py-1 text-[9px] font-semibold uppercase tracking-[0.25em] text-[#F5EFE6] backdrop-blur-xl md:px-5 md:py-2 md:text-xs">
              Find your people &amp; your plans
            </div>

            {/* Heading */}
            <h2 className="font-display tracking-headline text-[min(10vw,3rem)] font-semibold leading-[1.06] text-[#FBF8F3] drop-shadow-md md:text-[min(8vw,5rem)] lg:text-[min(7vw,5.4rem)] xl:text-7xl transition-all duration-500">
              Connect. Meet.
              <br className="hidden md:block" />
              <span className="italic font-normal text-[#FBA92A]">Experience.</span>
            </h2>

            {/* Subtitle */}
            <p className="mx-auto max-w-[min(90vw,320px)] text-[min(3.5vw,10px)] font-medium leading-relaxed text-[#F5EFE6]/85 md:max-w-xl md:text-sm lg:max-w-2xl lg:text-base xl:max-w-3xl xl:text-lg">
              Discover meaningful connections and find events worth being part of.
            </p>
          </div>

          {/* Glass Card */}
          <div className="glass-morphism w-full max-w-[340px] rounded-[24px] p-4 shadow-[0_24px_60px_-14px_rgba(12,9,7,0.65)] md:max-w-[390px] md:rounded-[30px] md:p-6 lg:p-[min(4vh,28px)] transition-all duration-500">
            <div className="flex flex-col items-center">
              {/* CTA Button */}
              <StartMatchingButton
                className="group relative flex w-full items-center justify-center gap-3 rounded-full bg-brand-gradient px-6 py-3 text-base font-semibold text-[#FFFDF9] shadow-[0_12px_30px_-8px_rgba(194,89,63,0.5)] transition duration-300 hover:scale-[1.02] hover:shadow-[0_16px_34px_-8px_rgba(194,89,63,0.6)] active:scale-[0.98] disabled:opacity-80 md:px-8 md:py-3.5 md:text-lg lg:px-10 lg:py-4 lg:text-xl"
              >
                <span>Start Exploring!</span>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 fill-[#FFFDF9] transition-transform duration-300 group-hover:scale-110 md:h-6 md:w-6 lg:h-7 lg:w-7"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </StartMatchingButton>

              {/* Tagline */}
              <p className="font-amoura-editorial mt-3.5 mb-2.5 text-xs text-[#F5EFE6]/90 md:text-sm">
                Discover events. Mark your interest. Make plans.
              </p>

              {/* Store Buttons */}
              <div className="flex w-full items-center justify-center gap-3">
                {/* App Store */}
                <Link
                  href="#"
                  className="flex flex-1 items-center gap-2 rounded-full border border-[#FBF8F3]/18 bg-[#181310]/65 px-3 py-2 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:bg-[#181310]/85 md:px-4 md:py-2"
                >
                  <svg
                    className="h-4 w-4 fill-[#FBF8F3] md:h-5 md:w-5"
                    viewBox="0 0 384 512"
                  >
                    <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 33-15.2 63.4-15.2 30.6 0 37.3 15.5 64.6 15.2 48.9-.7 90.1-81.5 103-125.2a153.9 153.9 0 0 1-37.9-26.1zm-71.1-177c22.1-26.7 36.9-64 32.8-101-31.4 1.3-69.4 20.9-92 47.1-20.6 23.6-38.6 61.8-33.8 97.4 34.7 2.7 70.9-16.8 93-43.5z" />
                  </svg>
                  <div className="text-left leading-none">
                    <p className="text-[7px] text-[#F5EFE6]/65 md:text-[8px]">Download on the</p>
                    <p className="text-[10px] font-bold text-[#FBF8F3] md:text-[12px]">App Store</p>
                  </div>
                </Link>

                {/* Google Play */}
                <Link
                  href="#"
                  className="flex flex-1 items-center gap-2 rounded-full border border-[#FBF8F3]/18 bg-[#181310]/65 px-3 py-2 backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:bg-[#181310]/85 md:px-4 md:py-2"
                >
                  <svg
                    className="h-4 w-4 fill-[#FBF8F3] md:h-5 md:w-5"
                    viewBox="0 0 512 512"
                  >
                    <path d="M325.3 234.3L104.6 13l280.8 161.2-60.1 60.1zM47 0C34 6.8 25.3 19.2 25.3 35.3v441.3c0 16.1 8.7 28.5 21.7 35.3l256.6-256L47 0zm425.2 225.6l-58.9-34.1-65.7 64.5 65.7 64.5 58.9-34.1c18-10.3 18-27.1 0-37.3l.1-.1zM104.6 499l220.7-221.3 60.1 60.1L104.6 499z" />
                  </svg>
                  <div className="text-left leading-none">
                    <p className="text-[7px] text-[#F5EFE6]/65 md:text-[8px]">GET IT ON</p>
                    <p className="text-[10px] font-bold text-[#FBF8F3] md:text-[12px]">Google Play</p>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </section>

      </div>

      {/* Animation */}
      <style jsx global>{`
        @keyframes zoom {
          0% {
            transform: scale(1);
          }

          100% {
            transform: scale(1.08);
          }
        }

        .animate-zoom {
          animation: zoom 20s ease-in-out infinite alternate;
        }
      `}</style>
    </div>
  );
}