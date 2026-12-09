"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { fetchStripePublishableKey } from "@/lib/api/subscription";
import { STRIPE_PUBLISHABLE_KEY } from "@/lib/env/public";

export function useStripePromise(): {
  stripePromise: Promise<Stripe | null> | null;
  error: string | null;
  loading: boolean;
} {
  const [stripePromise, setStripePromise] =
    useState<Promise<Stripe | null> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      let publishableKey = STRIPE_PUBLISHABLE_KEY;
      if (!publishableKey) {
        try {
          publishableKey = (await fetchStripePublishableKey()) ?? "";
        } catch {
          publishableKey = "";
        }
      }

      if (cancelled) return;

      if (!publishableKey) {
        setError(
          "Stripe is not configured. Set STRIPE_PUBLISHABLE_KEY on the API server.",
        );
        setLoading(false);
        return;
      }

      setStripePromise(loadStripe(publishableKey));
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { stripePromise, error, loading };
}

export default function PremiumStripeProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { stripePromise, error, loading } = useStripePromise();

  if (loading) {
    return (
      <p className="py-8 text-center text-sm text-text-secondary">
        Loading secure payment…
      </p>
    );
  }

  if (error || !stripePromise) {
    return (
      <p className="rounded-2xl border border-secondary-coral/40 bg-secondary-coral/10 px-4 py-3 text-sm font-medium text-[#7C4A1E] dark:text-secondary-coral">
        {error ?? "Could not initialize Stripe."}
      </p>
    );
  }

  return <Elements stripe={stripePromise}>{children}</Elements>;
}
