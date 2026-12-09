import { Suspense } from "react";
import AuthVerifyStepScreen from "@/components/AuthVerifyStepScreen";

export default function VerifyRegisterPage() {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-dvh w-full items-center justify-center bg-white"
          aria-busy
          aria-label="Loading"
        />
      }
    >
      <AuthVerifyStepScreen mode="signup" method="email" />
    </Suspense>
  );
}
