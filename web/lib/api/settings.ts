import ENDPOINTS from "@/lib/api/endpoints";
import { ApiError, extractApiErrorMessage } from "@/lib/api/client";
import { invalidateServerSessionCache } from "@/lib/auth-session";

/**
 * PATCH /settings/push-notifications — backend toggles current value (no envelope).
 */
export async function togglePushNotifications(): Promise<boolean> {
  const response = await fetch(
    `/api/v1/${ENDPOINTS.SETTINGS_PUSH_NOTIFICATIONS}`,
    {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    },
  );

  let data: { status?: boolean; message?: string } | null = null;
  try {
    data = (await response.json()) as { status?: boolean; message?: string };
  } catch {
    data = null;
  }

  if (!response.ok) {
    if (response.status === 401) {
      invalidateServerSessionCache();
    }
    throw new ApiError(
      extractApiErrorMessage(data ?? { message: response.statusText }),
      response.status,
      data,
    );
  }

  return Boolean(data?.status);
}
