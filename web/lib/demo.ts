/** Public demo settings, read at build time. */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
/** Where "Talk to Duple" goes. */
export const DUPLE_URL = (process.env.NEXT_PUBLIC_DUPLE_URL || "https://dupleit.com").replace(/\/$/, "");
