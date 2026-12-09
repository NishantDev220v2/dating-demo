"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { queueIceBreakerGameOpen } from "@/lib/ice-breaker-utils";

/** Legacy route — game runs in a modal on Discover */
export default function IceBreakerRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    queueIceBreakerGameOpen();
    router.replace("/discover");
  }, [router]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-text-secondary">
      Opening ice breaker…
    </div>
  );
}
