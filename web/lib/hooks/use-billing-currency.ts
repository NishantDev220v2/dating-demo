/**
 * use-billing-currency — resolves the user's billing currency once and caches it
 * for the entire premium/checkout flow.
 *
 * Priority:
 *   1. Browser timezone / locale heuristic (detectBrowserCountry)
 *
 * Returns a stable `CurrencyInfo` object: { countryCode, currency, symbol }
 */

"use client";

import { useMemo } from "react";
import {
  detectBrowserCountry,
  getCurrency,
  type CurrencyInfo,
} from "@/lib/currency";

/**
 * Resolves the billing currency from the user's detected country.
 * Result is memoized for the lifetime of the component.
 */
export function useBillingCurrency(): CurrencyInfo {
  return useMemo(() => {
    const countryCode = detectBrowserCountry();
    return getCurrency(countryCode);
  }, []);
}
