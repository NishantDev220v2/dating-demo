export const LEGAL_HELP_PATH = "/help";
export const LEGAL_PRIVACY_PATH = "/privacy";
export const SUPPORT_PATH = "/support";
export const APP_HOME_PATH = "/";
export const LEGAL_NEW_TAB_REL = "noopener noreferrer";

export function openLegalPage(path: string): void {
  if (typeof window === "undefined") return;
  window.open(path, "_blank", LEGAL_NEW_TAB_REL);
}
