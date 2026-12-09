"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { Toaster } from "sonner";
import { useTheme } from "@/lib/theme/ThemeContext";

const toastBase =
  "!font-sans !rounded-2xl !border !border-outline !shadow-[0_16px_40px_-12px_rgba(34,24,20,0.16)] !border-l-4 dark:!shadow-[0_16px_40px_-12px_rgba(0,0,0,0.72)] dark:!border-border";

/** Global toast host — success = sage emerald, error = Duple Match burnt sienna */
export default function AppToaster() {
  const { theme } = useTheme();

  return (
    <Toaster
      theme={theme}
      position="top-center"
      closeButton={false}
      richColors={false}
      gap={10}
      offset={16}
      duration={4000}
      icons={{
        success: (
          <CheckCircle2
            className="h-5 w-5 shrink-0 text-[#2D7A4F] dark:text-[#6CC08E]"
            strokeWidth={2.25}
            aria-hidden
          />
        ),
        error: (
          <AlertCircle
            className="h-5 w-5 shrink-0 text-primary-rose"
            strokeWidth={2.25}
            aria-hidden
          />
        ),
      }}
      toastOptions={{
        classNames: {
          toast: toastBase,
          title: "!font-semibold !text-sm !text-text-primary",
          description: "!text-xs !text-text-secondary",
          success:
            "!border-l-[#2D7A4F] !bg-[#F0F6F1] dark:!bg-surface dark:!border-border dark:!border-l-[#6CC08E]",
          error:
            "!border-l-primary-rose !bg-[#FCF0EC] dark:!bg-surface dark:!border-border dark:!border-l-primary-rose",
          info: "!bg-surface dark:!bg-surface dark:!border-border",
          warning: "!bg-[#FBF4E6] dark:!bg-surface dark:!border-border",
        },
      }}
    />
  );
}
