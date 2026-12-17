import { describe, it, expect, vi, beforeEach } from "vitest";
import { checkSubscription } from "./check";

function createMockSupabase(responses: Array<{ data: any; error: any }>) {
  let callIndex = 0;
  const chain = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn(() => {
      const resp = responses[Math.min(callIndex, responses.length - 1)]!;
      callIndex++;
      return Promise.resolve(resp);
    }),
  };

  return {
    supabase: {
      from: vi.fn(() => chain),
    } as any,
    chain,
  };
}

describe("checkSubscription schema resilience & gating", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("falls back when referral_bonus_days column does not exist and enforces expired trial", async () => {
    const expiredCreatedAt = new Date(
      Date.now() - 20 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { supabase, chain } = createMockSupabase([
      {
        data: null,
        error: {
          code: "42703",
          message: "column candidates.referral_bonus_days does not exist",
        },
      },
      {
        data: {
          subscription_status: "trial",
          trial_ends_at: null,
          subscription_ends_at: null,
          created_at: expiredCreatedAt,
        },
        error: null,
      },
    ]);

    const status = await checkSubscription(supabase, "user-1");

    expect(chain.select).toHaveBeenCalledTimes(2);
    expect(status.hasAccess).toBe(false);
    expect(status.status).toBe("expired");
  });

  it("grants access to active paid subscribers", async () => {
    const futureSubEnd = new Date(
      Date.now() + 10 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { supabase } = createMockSupabase([
      {
        data: {
          subscription_status: "active",
          subscription_ends_at: futureSubEnd,
          trial_ends_at: null,
          referral_bonus_days: 0,
        },
        error: null,
      },
    ]);

    const status = await checkSubscription(supabase, "user-2");
    expect(status).toEqual({
      hasAccess: true,
      status: "active",
      trialDaysLeft: 0,
    });
  });

  it("grants trial access when created_at is within 14 days and trial_ends_at column is absent", async () => {
    const recentCreatedAt = new Date(
      Date.now() - 3 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { supabase } = createMockSupabase([
      {
        data: null,
        error: { message: "column candidates.referral_bonus_days does not exist" },
      },
      {
        data: null,
        error: { message: "column candidates.trial_ends_at does not exist" },
      },
      {
        data: {
          subscription_status: "trial",
          subscription_ends_at: null,
          created_at: recentCreatedAt,
        },
        error: null,
      },
    ]);

    const status = await checkSubscription(supabase, "user-3");
    expect(status.hasAccess).toBe(true);
    expect(status.status).toBe("trial");
    expect(status.trialDaysLeft).toBeGreaterThanOrEqual(10);
  });
});
