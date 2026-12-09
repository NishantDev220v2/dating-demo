"use client";

import { GoogleOAuthProvider } from "@react-oauth/google";
import {
  GOOGLE_WEB_CLIENT_ID,
  isGoogleWebSignInConfigured,
} from "@/lib/env/public";

export default function AuthOAuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isGoogleWebSignInConfigured()) {
    return <>{children}</>;
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_WEB_CLIENT_ID}>
      {children}
    </GoogleOAuthProvider>
  );
}
