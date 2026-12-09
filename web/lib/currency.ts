/**
 * Client-side Stripe billing currency helpers (mirrors backend currencyUtils).
 * - United Kingdom & Crown Dependencies → GBP (£)
 * - European Union & Eurozone → EUR (€)
 * - United States & All other countries worldwide → USD ($)
 */

export type BillingCurrency = "eur" | "gbp" | "usd";

export type CurrencyInfo = {
  countryCode: string;
  currency: BillingCurrency;
  symbol: string;
};

const COUNTRY_TO_CURRENCY: Record<string, BillingCurrency> = {
  // United States & Territories
  US: "usd",
  USA: "usd",
  PR: "usd",
  VI: "usd",
  GU: "usd",
  AS: "usd",
  MP: "usd",

  // United Kingdom & Crown Dependencies
  GB: "gbp",
  UK: "gbp",
  IM: "gbp",
  GG: "gbp",
  JE: "gbp",

  // European Union & Eurozone Countries (EUR €)
  IE: "eur", // Ireland
  FR: "eur", // France
  DE: "eur", // Germany
  IT: "eur", // Italy
  ES: "eur", // Spain
  NL: "eur", // Netherlands
  BE: "eur", // Belgium
  AT: "eur", // Austria
  PT: "eur", // Portugal
  FI: "eur", // Finland
  GR: "eur", // Greece
  CY: "eur", // Cyprus
  EE: "eur", // Estonia
  LV: "eur", // Latvia
  LT: "eur", // Lithuania
  LU: "eur", // Luxembourg
  MT: "eur", // Malta
  SK: "eur", // Slovakia
  SI: "eur", // Slovenia
  HR: "eur", // Croatia
  AD: "eur", // Andorra
  MC: "eur", // Monaco
  SM: "eur", // San Marino
  VA: "eur", // Vatican
  ME: "eur", // Montenegro
  XK: "eur", // Kosovo
};

const CURRENCY_SYMBOLS: Record<BillingCurrency, string> = {
  usd: "$",
  gbp: "£",
  eur: "€",
};

const LOCALE_BY_CURRENCY: Record<BillingCurrency, string> = {
  usd: "en-US",
  gbp: "en-GB",
  eur: "en-IE",
};

const COUNTRY_NAME_TO_CODE: Record<string, string> = {
  "united states": "US",
  "united states of america": "US",
  usa: "US",
  us: "US",
  "united kingdom": "GB",
  "great britain": "GB",
  britain: "GB",
  england: "GB",
  scotland: "GB",
  wales: "GB",
  "northern ireland": "GB",
  uk: "GB",
  gb: "GB",
  ireland: "IE",
  "republic of ireland": "IE",
  eire: "IE",
  ie: "IE",
  germany: "DE",
  deutschland: "DE",
  de: "DE",
  france: "FR",
  fr: "FR",
  spain: "ES",
  españa: "ES",
  es: "ES",
  italy: "IT",
  italia: "IT",
  it: "IT",
  netherlands: "NL",
  holland: "NL",
  nl: "NL",
  belgium: "BE",
  be: "BE",
  austria: "AT",
  at: "AT",
  portugal: "PT",
  pt: "PT",
  greece: "GR",
  gr: "GR",
  finland: "FI",
  fi: "FI",
  sweden: "SE",
  se: "SE",
  norway: "NO",
  no: "NO",
  denmark: "DK",
  dk: "DK",
  switzerland: "CH",
  ch: "CH",
  poland: "PL",
  pl: "PL",
  canada: "CA",
  ca: "CA",
  australia: "AU",
  au: "AU",
  "new zealand": "NZ",
  nz: "NZ",
  india: "IN",
  in: "IN",
  singapore: "SG",
  sg: "SG",
  japan: "JP",
  jp: "JP",
  "united arab emirates": "AE",
  uae: "AE",
  ae: "AE",
  "south africa": "ZA",
  za: "ZA",
  brazil: "BR",
  brasil: "BR",
  br: "BR",
  mexico: "MX",
  mx: "MX",
};

export function normalizeCountryCode(input?: string | null): string | null {
  if (!input || typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();
  if (upper === "UK") return "GB";
  if (upper === "USA") return "US";
  if (upper.length === 2 && /^[A-Z]{2}$/.test(upper)) return upper;

  return COUNTRY_NAME_TO_CODE[trimmed.toLowerCase()] ?? null;
}

export function getCurrency(countryCode?: string | null): CurrencyInfo {
  const normalized = normalizeCountryCode(countryCode) || detectBrowserCountry();
  return {
    countryCode: normalized, // Real user country (e.g. US, GB, IN, IE)
    currency: "eur",         // Standard platform currency (€)
    symbol: "€",
  };
}

/** Detect user's actual country from browser locale / timezone for metadata/tax purposes. */
export function detectBrowserCountry(): string {
  if (typeof navigator === "undefined") return "US";

  try {
    const languages: readonly string[] =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || ""];

    for (const lang of languages) {
      if (!lang) continue;
      const parts = lang.split(/[-_]/);
      if (parts.length >= 2) {
        const region = parts[1].toUpperCase();
        if (/^[A-Z]{2}$/.test(region)) {
          return region;
        }
      }
    }

    const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone || "").trim().toLowerCase();
    if (tz.includes("london") || tz.includes("belfast")) return "GB";
    if (tz.includes("dublin") || tz === "eire") return "IE";
    if (tz.includes("paris")) return "FR";
    if (tz.includes("berlin")) return "DE";
    if (tz.includes("rome")) return "IT";
    if (tz.includes("madrid")) return "ES";
    if (tz.includes("kolkata") || tz.includes("calcutta")) return "IN";
    if (tz.startsWith("america/")) return "US";
    if (tz.startsWith("australia/")) return "AU";
  } catch {
    // ignore
  }

  return "US";
}

export function formatMoney(
  amount: number,
  _currency?: BillingCurrency | string,
): string {
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export const BILLING_COUNTRY_OPTIONS = [
  { code: "US", label: "United States", currency: "usd" as const },
  { code: "GB", label: "United Kingdom", currency: "gbp" as const },
  { code: "IE", label: "Ireland", currency: "eur" as const },
  { code: "CA", label: "Canada", currency: "usd" as const },
  { code: "AU", label: "Australia", currency: "usd" as const },
  { code: "DE", label: "Germany", currency: "eur" as const },
  { code: "FR", label: "France", currency: "eur" as const },
  { code: "ES", label: "Spain", currency: "eur" as const },
  { code: "IT", label: "Italy", currency: "eur" as const },
  { code: "NL", label: "Netherlands", currency: "eur" as const },
  { code: "BE", label: "Belgium", currency: "eur" as const },
  { code: "AT", label: "Austria", currency: "eur" as const },
  { code: "PT", label: "Portugal", currency: "eur" as const },
  { code: "CH", label: "Switzerland", currency: "eur" as const },
  { code: "SE", label: "Sweden", currency: "eur" as const },
  { code: "NO", label: "Norway", currency: "eur" as const },
  { code: "DK", label: "Denmark", currency: "eur" as const },
  { code: "FI", label: "Finland", currency: "eur" as const },
  { code: "PL", label: "Poland", currency: "eur" as const },
  { code: "GR", label: "Greece", currency: "eur" as const },
  { code: "IN", label: "India", currency: "usd" as const },
  { code: "SG", label: "Singapore", currency: "usd" as const },
  { code: "AE", label: "United Arab Emirates", currency: "usd" as const },
  { code: "NZ", label: "New Zealand", currency: "usd" as const },
  { code: "JP", label: "Japan", currency: "usd" as const },
  { code: "ZA", label: "South Africa", currency: "usd" as const },
  { code: "BR", label: "Brazil", currency: "usd" as const },
  { code: "MX", label: "Mexico", currency: "usd" as const },
] as const;
