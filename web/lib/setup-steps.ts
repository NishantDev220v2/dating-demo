/** Religion (backend step 3) is optional on web — not shown in the setup UI. */

export const SKIPPED_SETUP_STEPS = [3] as const;

/** Visible setup steps in route order (step 3 omitted). */
export const SETUP_ROUTE_STEPS = [1, 2, 4, 5, 6, 7] as const;

export const SETUP_DISPLAY_TOTAL = SETUP_ROUTE_STEPS.length;

/** Normalize backend `incompleteProfileStep` (skip optional steps). */
export function normalizeSetupStep(step?: number | null): number {
  if (step == null || step < 1) return 1;
  if (step === 3) return 4;
  if (step > 7) return 7;
  return step;
}

export function getSetupPathForStep(step?: number | null): string {
  const n = normalizeSetupStep(step);
  switch (n) {
    case 2:
      return "/auth/setup/step2";
    case 4:
      return "/auth/setup/step4";
    case 5:
      return "/auth/setup/step5";
    case 6:
      return "/auth/setup/step6";
    case 7:
      return "/auth/setup/step7";
    default:
      return "/auth/setup";
  }
}

/** Step number (1–7) for a setup route pathname. */
export function getSetupStepFromPath(pathname: string): number {
  const match = pathname.match(/\/auth\/setup(?:\/step(\d+))?\/?$/);
  if (!match?.[1]) return 1;
  const step = parseInt(match[1], 10);
  if (!Number.isFinite(step) || step < 1 || step > 7) return 1;
  return step;
}

export function isSkippedSetupPath(pathname: string): boolean {
  return getSetupStepFromPath(pathname) === 3;
}

/** UI label e.g. "Step 2 of 6" for a route step (2, 4, 5, …). */
export function getSetupDisplayProgress(routeStep: number): {
  current: number;
  total: number;
} {
  const idx = SETUP_ROUTE_STEPS.indexOf(
    routeStep as (typeof SETUP_ROUTE_STEPS)[number],
  );
  return {
    current: idx >= 0 ? idx + 1 : 1,
    total: SETUP_DISPLAY_TOTAL,
  };
}

/** Progress label and bar width for a setup route step. */
export function getSetupProgressForRoute(routeStep: number): {
  label: string;
  percent: number;
  width: string;
} {
  const { current, total } = getSetupDisplayProgress(routeStep);
  const percent = Math.round((current / total) * 100);
  const width = `${(current / total) * 100}%`;
  return {
    label: `Step ${current} of ${total}`,
    percent,
    width,
  };
}
