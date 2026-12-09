"use client";

import { useEffect } from "react";

/**
 * Standalone legal pages use their own scroll container; lock document scroll so
 * the wheel targets that region instead of the app viewport shell.
 */
export default function LegalPageScrollLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;

    html.classList.add("legal-page");
    body.classList.add("legal-page");
    html.classList.remove("app-viewport-locked");
    body.classList.remove("app-viewport-locked");

    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";

    return () => {
      html.classList.remove("legal-page");
      body.classList.remove("legal-page");
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, []);

  return children;
}
