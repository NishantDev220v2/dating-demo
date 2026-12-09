"use client";

import { useMemo, useState } from "react";
import {
  CardCvcElement,
  CardExpiryElement,
  CardNumberElement,
  useElements,
  useStripe,
} from "@stripe/react-stripe-js";
import { CreditCard, User } from "lucide-react";
import { authForm, inputClass } from "@/lib/auth-form-styles";
import { useTheme } from "@/lib/theme/ThemeContext";
import {
  fetchCurrentSubscription,
  syncSubscription,
  upgradeSubscription,
} from "@/lib/api/subscription";
import { invalidateSidebarCache } from "@/lib/hooks/use-sidebar-data";
import type { PremiumPlanView } from "@/lib/subscription-mappers";
import { toastApiError, toastError } from "@/lib/toast";

const fieldWrapperClass =
  "flex h-[50px] md:h-[58px] w-full items-center rounded-full border border-outline bg-surface/50 dark:bg-surface-alt/40 px-5 md:px-6 transition-all focus-within:bg-surface focus-within:border-primary-rose/50 focus-within:ring-4 focus-within:ring-primary-rose/10 cursor-text";

type PremiumCheckoutFormProps = {
  plan: PremiumPlanView;
  billingEmail?: string | null;
  /** ISO 3166-1 alpha-2 country code — selects the correct Stripe currency on the backend. */
  countryCode?: string | null;
  disabled?: boolean;
  onSuccess: () => void;
};

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={authForm.label}
    >
      {children}
    </label>
  );
}

export default function PremiumCheckoutForm({
  plan,
  billingEmail,
  countryCode,
  disabled,
  onSuccess,
}: PremiumCheckoutFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const { isDark } = useTheme();
  const [loading, setLoading] = useState(false);
  const [cardholderName, setCardholderName] = useState("");

  const stripeFieldStyle = useMemo(
    () => ({
      base: {
        fontSize: "15px",
        lineHeight: "22px",
        color: isDark ? "#F5EFE6" : "#221814",
        fontFamily:
          "var(--font-amoura-sans), -apple-system, BlinkMacSystemFont, sans-serif",
        "::placeholder": {
          color: isDark ? "#8E7D70" : "#9A8A7E",
        },
        iconColor: isDark ? "#FB923C" : "#C2410C",
      },
      invalid: {
        color: "#9A3412",
        iconColor: "#9A3412",
      },
    }),
    [isDark],
  );

  const handleSubmit = async () => {
    if (!stripe || !elements || disabled) return;

    const cardNumber = elements.getElement(CardNumberElement);
    if (!cardNumber) {
      toastError("Card fields are not ready. Please try again.");
      return;
    }

    if (!cardholderName.trim()) {
      toastError("Please enter the name on your card.");
      return;
    }

    setLoading(true);

    try {
      const { error: pmError, paymentMethod } = await stripe.createPaymentMethod({
        type: "card",
        card: cardNumber,
        billing_details: {
          name: cardholderName.trim(),
          email: billingEmail ?? undefined,
        },
      });

      if (pmError) {
        throw new Error(pmError.message ?? "Could not process card.");
      }
      if (!paymentMethod?.id) {
        throw new Error("Failed to create payment method.");
      }

      const result = await upgradeSubscription(plan.id, paymentMethod.id, countryCode);

      if (result.clientSecret) {
        const { error: confirmError } = await stripe.confirmCardPayment(
          result.clientSecret,
          { payment_method: paymentMethod.id },
        );
        if (confirmError) {
          throw new Error(confirmError.message ?? "Payment confirmation failed.");
        }
      } else if (result.status && result.status !== "active") {
        throw new Error(
          "Payment is still processing. Refresh the page in a moment.",
        );
      }

      // Sync subscription with backend so isPremium is active immediately everywhere
      await syncSubscription().catch(() => fetchCurrentSubscription().catch(() => null));
      invalidateSidebarCache({ emit: true });

      onSuccess();
    } catch (e) {
      toastApiError(
        e,
        e instanceof Error ? e.message : "Payment failed. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-3 flex items-center gap-2">
          <User className="h-4 w-4 text-primary-rose" />
          <h3 className="text-base font-semibold font-display tracking-tight text-text-primary">Billing details</h3>
        </div>
        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="cardholder-name">Name on card</FieldLabel>
            <input
              id="cardholder-name"
              type="text"
              autoComplete="cc-name"
              value={cardholderName}
              onChange={(e) => setCardholderName(e.target.value)}
              placeholder="As shown on your card"
              className={inputClass()}
            />
          </div>
          {billingEmail ? (
            <div>
              <FieldLabel htmlFor="billing-email">Receipt email</FieldLabel>
              <input
                id="billing-email"
                type="email"
                readOnly
                value={billingEmail}
                className={`${inputClass()} bg-surface-dim/50`}
              />
            </div>
          ) : null}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-primary-rose" />
          <h3 className="text-base font-semibold font-display tracking-tight text-text-primary">Card details</h3>
        </div>
        <div className="space-y-4">
          <div>
            <FieldLabel>Card number</FieldLabel>
            <div className={fieldWrapperClass}>
              <CardNumberElement
                key={isDark ? "card-number-dark" : "card-number-light"}
                className="w-full"
                options={{
                  style: stripeFieldStyle,
                  showIcon: true,
                  placeholder: "1234 1234 1234 1234",
                }}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <FieldLabel>Expiry</FieldLabel>
              <div className={fieldWrapperClass}>
                <CardExpiryElement
                  key={isDark ? "card-expiry-dark" : "card-expiry-light"}
                  className="w-full"
                  options={{
                    style: stripeFieldStyle,
                    placeholder: "MM / YY",
                  }}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Security code</FieldLabel>
              <div className={fieldWrapperClass}>
                <CardCvcElement
                  key={isDark ? "card-cvc-dark" : "card-cvc-light"}
                  className="w-full"
                  options={{
                    style: stripeFieldStyle,
                    placeholder: "CVC",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={() => void handleSubmit()}
        disabled={!stripe || loading || disabled}
        className={authForm.btnPrimary}
      >
        {loading ? "Processing…" : `Pay ${plan.priceLabel}`}
      </button>

      <p className="text-center text-[11px] font-medium text-text-secondary">
        You will be charged exactly{" "}
        <span className="font-bold text-text-primary">
          {plan.priceLabel} {plan.currency.toUpperCase()}
        </span>.
      </p>
    </div>
  );
}
