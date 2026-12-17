"use client";

import React, { useState } from "react";
import Script from "next/script";
import { Button } from "@/components/ui/button";

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => {
      open: () => void;
    };
  }
}

export interface FeaturedJobBoostCardProps {
  jobTitle: string;
  applicationLink?: string;
}

const MARKET_PRICES: Record<string, { label: string; price: string }> = {
  in: { label: "India (INR)", price: "₹999" },
  global: { label: "US & Global (USD)", price: "$19" },
  gb: { label: "UK (GBP)", price: "£15" },
  ae: { label: "UAE & Gulf (AED)", price: "69 AED" },
};

/**
 * Optional B2B Featured Job Boost checkout card shown after an employer posts a free listing.
 */
export function FeaturedJobBoostCard({
  jobTitle,
  applicationLink,
}: FeaturedJobBoostCardProps) {
  const [countryCode, setCountryCode] = useState("in");
  const [loading, setLoading] = useState(false);
  const [boosted, setBoosted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scriptLoaded, setScriptLoaded] = useState(false);

  const selected = MARKET_PRICES[countryCode] ?? MARKET_PRICES.in;

  const handleFeatureCheckout = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/employer/feature-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitle: jobTitle || "Featured Job Opening",
          applicationLink,
          countryCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || data.error || "Unable to start checkout");
      }

      if (!scriptLoaded && !window.Razorpay) {
        throw new Error("Payment script is still loading. Please try again.");
      }

      const rzp = new window.Razorpay({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        order_id: data.orderId,
        name: "DecaJobs",
        description: `30-Day Featured Job Boost (${selected.price})`,
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch("/api/employer/feature-job", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              jobTitle,
            }),
          });
          if (verifyRes.ok) {
            setBoosted(true);
          } else {
            setError("Payment could not be verified. Contact support if debited.");
          }
          setLoading(false);
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      });
      rzp.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed");
      setLoading(false);
    }
  };

  if (boosted) {
    return (
      <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left">
        <p className="text-sm font-semibold text-emerald-900">
          Featured Boost Confirmed for 30 Days
        </p>
        <p className="mt-1 text-xs text-emerald-700">
          Your role will receive pinned placement on the job board and priority highlighting in matching candidate digests.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50/70 p-4 text-left">
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onLoad={() => setScriptLoaded(true)}
      />
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-semibold text-blue-800">
          Optional Boost · 30 Days
        </span>
        <span className="text-sm font-bold text-blue-950">{selected.price}</span>
      </div>
      <h3 className="mt-2 text-sm font-semibold text-neutral-900">
        Want 5x Faster Applications? Feature This Role
      </h3>
      <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
        Standard listings remain 100% free. Boost for 30 days to pin your role at the top of search results and highlight it inside matching Daily 10 emails.
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {Object.entries(MARKET_PRICES).map(([code, meta]) => (
          <button
            key={code}
            type="button"
            onClick={() => setCountryCode(code)}
            className={`rounded-lg border px-2 py-1 text-[11px] font-medium transition-colors ${
              countryCode === code
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50"
            }`}
          >
            {meta.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="mt-2 text-xs text-red-700" role="alert">
          {error}
        </p>
      )}

      <Button
        type="button"
        variant="primary"
        size="sm"
        className="mt-3 w-full"
        isLoading={loading}
        onClick={handleFeatureCheckout}
      >
        Boost Listing ({selected.price} One-Time) →
      </Button>
    </div>
  );
}
