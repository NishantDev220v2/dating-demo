import type { Metadata } from "next";
import localFont from "next/font/local";
import AppToaster from "@/components/AppToaster";
import IceBreakerProvider from "@/components/IceBreakerProvider";
import GuidedTourProvider from "@/components/GuidedTourProvider";
import MobileViewportProvider from "@/components/MobileViewportProvider";
import { ThemeProvider, antiFoucScript } from "@/lib/theme/ThemeContext";
import DemoBanner from "@/components/DemoBanner";
import { DEMO_MODE } from "@/lib/demo";
import "./globals.css";

const jakarta = localFont({
  src: "./fonts/plus-jakarta-sans-latin.woff2",
  variable: "--font-amoura-sans",
  weight: "400 800",
  style: "normal",
  display: "swap",
});

const fraunces = localFont({
  src: [
    {
      path: "./fonts/fraunces-normal-latin.woff2",
      weight: "400 700",
      style: "normal",
    },
    {
      path: "./fonts/fraunces-italic-latin.woff2",
      weight: "400 700",
      style: "italic",
    },
  ],
  variable: "--font-amoura-display",
  display: "swap",
});

const manrope = localFont({
  src: "./fonts/manrope-latin.woff2",
  variable: "--font-amoura-manrope",
  weight: "400 700",
  style: "normal",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Duple Match",
  description:
    "Curated introductions, meaningful gatherings, and unhurried conversations — designed to bring the right people closer.",
  icons: {
    icon: [{ url: "/images/duple-mark.svg", type: "image/svg+xml" }],
    apple: [{ url: "/images/duple-mark.svg", type: "image/svg+xml" }],
  },
  // The public demo is full of made-up people: keep it out of search results.
  ...(DEMO_MODE && { robots: { index: false, follow: false } }),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${fraunces.variable} ${manrope.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: antiFoucScript }} />
      </head>
      <body
        suppressHydrationWarning
        className={`${jakarta.className} flex min-h-dvh flex-col overflow-x-hidden bg-background text-text-primary transition-colors duration-200`}
      >
        <ThemeProvider>
          <MobileViewportProvider>
            <DemoBanner />
            <AppToaster />
            <IceBreakerProvider>
              <GuidedTourProvider>{children}</GuidedTourProvider>
            </IceBreakerProvider>
          </MobileViewportProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
