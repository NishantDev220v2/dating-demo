import {
  requestLoginOtp,
  requestRegisterOtp,
  verifyLoginOtp,
  verifyRegisterOtp,
  toIdentifier,
  type AuthMethod,
  type AuthSuccessPayload,
} from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

export type OtpFlowMode = "signin" | "signup";

const OTP_FLOW_STORAGE_KEY = "everbond_otp_flow";

type StoredOtpFlow = {
  mode: OtpFlowMode;
  method: AuthMethod;
  identifier: string;
};

export function saveOtpFlow(
  mode: OtpFlowMode,
  method: AuthMethod,
  value: string,
): void {
  if (typeof window === "undefined") return;
  const identifier = toIdentifier(method, value);
  sessionStorage.setItem(
    OTP_FLOW_STORAGE_KEY,
    JSON.stringify({ mode, method, identifier } satisfies StoredOtpFlow),
  );
}

export function readOtpFlow(): StoredOtpFlow | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(OTP_FLOW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredOtpFlow;
    if (!parsed?.mode || !parsed?.method || !parsed?.identifier) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearOtpFlow(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(OTP_FLOW_STORAGE_KEY);
}

function isUserNotFoundError(err: ApiError): boolean {
  return err.status === 404 || /user not found/i.test(err.message);
}

function isAlreadyRegisteredError(err: ApiError): boolean {
  return (
    err.status === 422 ||
    err.status === 409 ||
    /already registered|phone number is already registered/i.test(err.message)
  );
}

function isRegisterFirstError(err: ApiError): boolean {
  return /register first/i.test(err.message);
}

function isAlreadyRegisteredVerifyError(err: ApiError): boolean {
  return /already registered|please log in/i.test(err.message);
}

/**
 * Send OTP — picks login or register based on whether the account exists.
 * Never asks the user to choose sign-in vs sign-up.
 */
export async function requestIdentifierOtp(
  method: AuthMethod,
  value: string,
): Promise<OtpFlowMode> {
  const identifier = toIdentifier(method, value);

  try {
    await requestLoginOtp(identifier);
    saveOtpFlow("signin", method, value);
    return "signin";
  } catch (loginErr) {
    if (loginErr instanceof ApiError && isUserNotFoundError(loginErr)) {
      try {
        await requestRegisterOtp(method, value);
        saveOtpFlow("signup", method, value);
        return "signup";
      } catch (registerErr) {
        if (
          registerErr instanceof ApiError &&
          isAlreadyRegisteredError(registerErr)
        ) {
          await requestLoginOtp(identifier);
          saveOtpFlow("signin", method, value);
          return "signin";
        }
        throw registerErr;
      }
    }
    if (loginErr instanceof ApiError && isAlreadyRegisteredError(loginErr)) {
      await requestLoginOtp(identifier);
      saveOtpFlow("signin", method, value);
      return "signin";
    }
    throw loginErr;
  }
}

/** Verify OTP — uses stored flow, with fallbacks if the user crossed paths. */
export async function verifyIdentifierOtp(
  method: AuthMethod,
  value: string,
  otp: string,
): Promise<AuthSuccessPayload> {
  const identifier = toIdentifier(method, value);
  const stored = readOtpFlow();
  const mode: OtpFlowMode =
    stored?.identifier === identifier && stored.method === method
      ? stored.mode
      : "signin";

  try {
    const result =
      mode === "signup"
        ? await verifyRegisterOtp(identifier, otp)
        : await verifyLoginOtp(identifier, otp);
    clearOtpFlow();
    return result;
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;

    if (mode === "signup" && isAlreadyRegisteredVerifyError(err)) {
      const result = await verifyLoginOtp(identifier, otp);
      clearOtpFlow();
      return result;
    }

    if (mode === "signin" && (isUserNotFoundError(err) || isRegisterFirstError(err))) {
      const result = await verifyRegisterOtp(identifier, otp);
      clearOtpFlow();
      return result;
    }

    throw err;
  }
}
