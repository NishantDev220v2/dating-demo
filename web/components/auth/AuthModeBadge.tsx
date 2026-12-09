import type { AuthMode } from "@/lib/auth-mode";

export default function AuthModeBadge({ mode }: { mode: AuthMode }) {
  const isSignin = mode === "signin";

  return (
    <span
      className={`mb-3 inline-flex rounded-md px-2.5 py-1 text-xs font-medium ${
        isSignin
          ? "bg-zinc-100 text-zinc-600"
          : "bg-primary-rose/10 text-primary-rose"
      }`}
    >
      {isSignin ? "Logging in" : "Signing up"}
    </span>
  );
}
