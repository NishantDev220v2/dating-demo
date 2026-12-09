import ENDPOINTS from "@/lib/api/endpoints";
import { apiRequest } from "@/lib/api/client";
import type { AuthUser } from "@/lib/auth-session";
import { clearAuthSession } from "@/lib/auth-session";

export type AuthSuccessPayload = {
  user: AuthUser;
  accessToken: string;
  tokenType: string;
  expiresIn: string;
};

export type AuthMethod = "email" | "phone";

/** Digits-only phone for backend identifier (see authValidator). */
export function normalizePhoneIdentifier(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function toIdentifier(method: AuthMethod, value: string): string {
  const trimmed = value.trim();
  return method === "phone" ? normalizePhoneIdentifier(trimmed) : trimmed;
}

/** Sign up — POST auth/register (Duple Match AuthSlice register) */
export async function requestRegisterOtp(
  method: AuthMethod,
  value: string,
): Promise<void> {
  const body =
    method === "email"
      ? { email: value.trim() }
      : { phoneNumber: normalizePhoneIdentifier(value) };

  await apiRequest<null>(ENDPOINTS.REGISTER, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/** Sign in — POST auth/login (Duple Match AuthSlice login) */
export async function requestLoginOtp(identifier: string): Promise<void> {
  await apiRequest<null>(ENDPOINTS.LOGIN, {
    method: "POST",
    body: JSON.stringify({ identifier }),
  });
}

/** Sign up OTP — POST auth/verify-register (Duple Match verifyOtp) */
export async function verifyRegisterOtp(
  identifier: string,
  otp: string,
): Promise<AuthSuccessPayload> {
  const envelope = await apiRequest<AuthSuccessPayload>(
    ENDPOINTS.VERIFY_REGISTER_OTP,
    {
      method: "POST",
      body: JSON.stringify({ identifier, otp }),
    },
  );

  if (!envelope.data?.accessToken) {
    throw new Error("Invalid response from server");
  }

  return envelope.data;
}

/** Sign in OTP — POST auth/verify-login (Duple Match varifyLogin) */
export async function verifyLoginOtp(
  identifier: string,
  otp: string,
): Promise<AuthSuccessPayload> {
  const envelope = await apiRequest<AuthSuccessPayload>(
    ENDPOINTS.VERIFY_LOGIN_OTP,
    {
      method: "POST",
      body: JSON.stringify({ identifier, otp }),
    },
  );

  if (!envelope.data?.accessToken) {
    throw new Error("Invalid response from server");
  }

  return envelope.data;
}

/** @deprecated Use requestIdentifierOtp from @/lib/otp-flow */
export async function requestOtp(
  mode: "signup" | "signin",
  method: AuthMethod,
  value: string,
): Promise<void> {
  const identifier = toIdentifier(method, value);
  if (mode === "signup") {
    await requestRegisterOtp(method, value);
  } else {
    await requestLoginOtp(identifier);
  }
}

/** @deprecated Use verifyIdentifierOtp from @/lib/otp-flow */
export async function verifyOtp(
  mode: "signup" | "signin",
  method: AuthMethod,
  value: string,
  otp: string,
): Promise<AuthSuccessPayload> {
  const identifier = toIdentifier(method, value);
  if (mode === "signup") {
    return verifyRegisterOtp(identifier, otp);
  }
  return verifyLoginOtp(identifier, otp);
}

export type SocialAuthUserPayload = {
  email: string;
  name: string;
  photo?: string;
};

/** POST /auth/google — same contract as Duple Match mobile */
export async function loginWithGoogle(params: {
  idToken: string;
  user: SocialAuthUserPayload;
}): Promise<AuthSuccessPayload> {
  const envelope = await apiRequest<AuthSuccessPayload>(ENDPOINTS.AUTH_GOOGLE, {
    method: "POST",
    body: JSON.stringify({
      idToken: params.idToken,
      user: {
        email: params.user.email,
        name: params.user.name,
        photo: params.user.photo ?? "",
      },
    }),
  });

  if (!envelope.data?.accessToken) {
    throw new Error("Invalid response from server");
  }

  return envelope.data;
}

/** POST /auth/apple — same contract as Duple Match mobile */
export async function loginWithApple(params: {
  identityToken: string;
  user: SocialAuthUserPayload;
}): Promise<AuthSuccessPayload> {
  const envelope = await apiRequest<AuthSuccessPayload>(ENDPOINTS.AUTH_APPLE, {
    method: "POST",
    body: JSON.stringify({
      identityToken: params.identityToken,
      user: {
        email: params.user.email,
        name: params.user.name,
        photo: params.user.photo ?? "",
      },
    }),
  });

  if (!envelope.data?.accessToken) {
    throw new Error("Invalid response from server");
  }

  return envelope.data;
}

/** POST /auth/logout — then clear local session */
export async function logoutUser(): Promise<void> {
  try {
    await apiRequest<unknown>(ENDPOINTS.LOGOUT, {
      method: "POST",
      auth: true,
    });
  } finally {
    await clearAuthSession();
  }
}
