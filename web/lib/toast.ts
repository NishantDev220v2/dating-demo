import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";

const toastOpts = {
  classNames: {
    toast: "!font-sans",
    title: "!font-semibold !text-sm !text-text-primary",
  },
} as const;

export function toastSuccess(message: string, id?: string): void {
  toast.success(message, { id: id ?? message });
}

export function toastError(message: string): void {
  toast.error(message, toastOpts);
}

/** Some legacy endpoints return HTTP 200 + a success message without `success: true`. */
function isLegacySuccessApiError(error: unknown): error is ApiError {
  if (!(error instanceof ApiError) || error.status !== 200) {
    return false;
  }
  return /successfully/i.test(error.message);
}

export function toastApiError(error: unknown, fallback: string): void {
  if (isLegacySuccessApiError(error)) {
    toastSuccess(error.message);
    return;
  }
  toast.error(error instanceof ApiError ? error.message : fallback, toastOpts);
}

export {
  toastUpgradePrompt,
  type ToastUpgradePromptOptions,
} from "@/components/UpgradeToast";