"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Religion step is optional on web — route kept for old links only. */
export default function SetupStep3Redirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/auth/setup/step4");
  }, [router]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-text-secondary">
      Continuing…
    </div>
  );
}
