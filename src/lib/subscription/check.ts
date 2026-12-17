import { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_TRIAL_DAYS,
  queryCandidateWithFallback,
} from "./schema-fallback";

export interface SubscriptionStatus {
  hasAccess: boolean;
  status: "trial" | "active" | "expired" | "cancelled";
  trialDaysLeft: number;
  message?: string;
}

interface CandidateSubRow {
  subscription_status?: string | null;
  trial_ends_at?: string | null;
  subscription_ends_at?: string | null;
  referral_bonus_days?: number | null;
  created_at?: string | null;
}

const CHECK_SUB_SELECT_TIERS = [
  "subscription_status, trial_ends_at, subscription_ends_at, referral_bonus_days, created_at",
  "subscription_status, trial_ends_at, subscription_ends_at, created_at",
  "subscription_status, subscription_ends_at, created_at",
  "created_at",
] as const;

/**
 * Check if a user has access to premium features.
 * Returns true if: trial is active OR subscription is active.
 */
export async function checkSubscription(
  supabase: SupabaseClient,
  userId: string
): Promise<SubscriptionStatus> {
  const { data: candidate, error } = await queryCandidateWithFallback<CandidateSubRow>(
    CHECK_SUB_SELECT_TIERS,
    (selectFields) =>
      supabase
        .from("candidates")
        .select(selectFields)
        .eq("id", userId)
        .maybeSingle()
  );

  if (error || !candidate) {
    // No candidate record (or query error) — treat as new trial user
    return {
      hasAccess: true,
      status: "trial",
      trialDaysLeft: DEFAULT_TRIAL_DAYS,
    };
  }

  const now = new Date();
  const trialEnd = candidate.trial_ends_at
    ? new Date(candidate.trial_ends_at)
    : candidate.created_at
      ? new Date(
          new Date(candidate.created_at).getTime() +
            DEFAULT_TRIAL_DAYS * 24 * 60 * 60 * 1000
        )
      : null;
  const subEnd = candidate.subscription_ends_at
    ? new Date(candidate.subscription_ends_at)
    : null;
  const bonusDays = candidate.referral_bonus_days || 0;

  // Active subscription
  if (candidate.subscription_status === "active" && subEnd && subEnd > now) {
    return { hasAccess: true, status: "active", trialDaysLeft: 0 };
  }

  // Trial period (including referral bonus days)
  if (trialEnd && !Number.isNaN(trialEnd.getTime())) {
    const effectiveTrialEnd = new Date(
      trialEnd.getTime() + bonusDays * 24 * 60 * 60 * 1000
    );
    const daysLeft = Math.ceil(
      (effectiveTrialEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysLeft > 0) {
      return { hasAccess: true, status: "trial", trialDaysLeft: daysLeft };
    }
  }

  // Trial expired, no active subscription
  return {
    hasAccess: false,
    status: "expired",
    trialDaysLeft: 0,
    message:
      "Your 14-day free trial has ended. Subscribe to DecaJobs Sprint Pass (₹149) or Pro (₹299/month) to continue using AI tools and daily job alerts.",
  };
}
