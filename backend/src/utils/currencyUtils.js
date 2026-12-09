/**
 * Shared Stripe billing currency helpers.
 * Base currency: EUR (€), US → usd ($), GB → gbp (£), IE/EU → eur (€).
 */

const SUPPORTED_CURRENCIES = ["eur", "gbp", "usd"];

const COUNTRY_TO_CURRENCY = {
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

const CURRENCY_SYMBOLS = {
  usd: "$",
  gbp: "£",
  eur: "€",
};

const COUNTRY_NAME_TO_CODE = {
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

/**
 * Normalize free-text or ISO country input to ISO-3166 alpha-2 (uppercase).
 */
function normalizeCountryCode(input) {
  if (!input || typeof input !== "string") return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  const upper = trimmed.toUpperCase();
  if (upper === "UK") return "GB";
  if (upper === "USA") return "US";
  if (upper.length === 2 && /^[A-Z]{2}$/.test(upper)) return upper;

  const mapped = COUNTRY_NAME_TO_CODE[trimmed.toLowerCase()];
  return mapped || null;
}

/**
 * Map country → Stripe currency config (symbol + env price id fallback).
 * @param {string} countryCode
 */
function getCurrency(countryCode) {
  const normalized = normalizeCountryCode(countryCode) || "US";
  return {
    countryCode: normalized, // Real customer country (e.g. US, GB, IN, IE)
    currency: "eur",         // Standard platform billing currency (€)
    symbol: "€",
    priceId: process.env.STRIPE_PRICE_EUR || null,
  };
}

/**
 * Resolve display price for a plan in a given currency.
 * Always resolves to EUR base price.
 */
function getPlanAmount(plan, _currency) {
  const byCurrency = plan?.pricesByCurrency;
  if (byCurrency && typeof byCurrency === "object") {
    const amount = byCurrency.eur;
    if (amount !== undefined && amount !== null && Number.isFinite(Number(amount))) {
      return Number(amount);
    }
  }
  return Number(plan?.price) || 0;
}

/**
 * Resolve Stripe Price ID for a plan + currency.
 * Order: plan.stripePriceIds.eur → env STRIPE_PRICE_EUR → plan.stripePriceId
 */
function getPlanPriceId(plan, _currency) {
  const fromMap = plan?.stripePriceIds?.eur;
  if (fromMap) return fromMap;

  if (process.env.STRIPE_PRICE_EUR) return process.env.STRIPE_PRICE_EUR;

  // Base price (EUR)
  if (plan?.stripePriceId) return plan.stripePriceId;
  return null;
}

/**
 * Detect country from phone E.164 / national prefixes.
 */
function countryFromPhone(phoneNumber) {
  if (!phoneNumber || typeof phoneNumber !== "string") return null;
  const digits = phoneNumber.replace(/\D/g, "");
  if (!digits) return null;

  // Common international prefixes (longest first)
  if (digits.startsWith("353")) return "IE";
  if (digits.startsWith("44")) return "GB";
  if (digits.startsWith("1") && digits.length >= 11) return "US";
  // Stored without + but with country code already stripped is ambiguous
  return null;
}

/**
 * Best-effort country from Cloudflare / proxy headers.
 */
function countryFromRequest(req) {
  if (!req?.headers) return null;
  const headers = req.headers;
  const candidates = [
    headers["cf-ipcountry"],
    headers["x-vercel-ip-country"],
    headers["x-country-code"],
    headers["cloudfront-viewer-country"],
  ];
  for (const value of candidates) {
    const code = normalizeCountryCode(value);
    if (code && code !== "XX" && code !== "T1") return code;
  }
  return null;
}

/**
 * Attach a plain currency payload for clients.
 */
function toCurrencyPayload(countryCode) {
  const info = getCurrency(countryCode);
  return {
    countryCode: info.countryCode,
    currency: info.currency,
    symbol: info.symbol,
  };
}

/**
 * Localize a plan document for API responses.
 */
function localizePlanForCurrency(plan, countryCode) {
  const info = getCurrency(countryCode);
  const price = getPlanAmount(plan, info.currency);
  const stripePriceId = getPlanPriceId(plan, info.currency);

  const base =
    typeof plan.toObject === "function"
      ? plan.toObject({ virtuals: false })
      : { ...plan };

  return {
    ...base,
    price,
    currency: info.currency,
    currencySymbol: info.symbol,
    countryCode: info.countryCode,
    stripePriceId: stripePriceId || base.stripePriceId || null,
  };
}

module.exports = {
  SUPPORTED_CURRENCIES,
  CURRENCY_SYMBOLS,
  getCurrency,
  normalizeCountryCode,
  getPlanAmount,
  getPlanPriceId,
  countryFromPhone,
  countryFromRequest,
  toCurrencyPayload,
  localizePlanForCurrency,
};
