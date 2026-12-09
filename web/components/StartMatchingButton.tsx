"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { resolveAuthenticatedEntryPath } from "@/lib/auth-entry";

type Props = {
  className?: string;
  children: ReactNode;
};

export default function StartMatchingButton({ className, children }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (loading) return;
    setLoading(true);

    try {
      const destination = await resolveAuthenticatedEntryPath();
      router.push(destination ?? "/auth");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={loading}
      className={className}
      aria-busy={loading}
    >
      {children}
    </button>
  );
}
