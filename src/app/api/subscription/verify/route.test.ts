import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createHmac } from "crypto";

const mockGetUser = vi.fn();
const mockEq = vi.fn();
const mockUpdate = vi.fn();
const mockFrom = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({
    auth: {
      getUser: mockGetUser,
    },
  })),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({
    from: mockFrom,
  })),
}));

import { POST } from "./route";

describe("POST /api/subscription/verify", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      RAZORPAY_KEY_SECRET: "test_secret_123",
      NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service_role_key",
    };
    mockGetUser.mockResolvedValue({
      data: { user: { id: "user-123", email: "user@example.com" } },
      error: null,
    });
    mockEq.mockResolvedValue({ error: null });
    mockUpdate.mockReturnValue({ eq: mockEq });
    mockFrom.mockReturnValue({ update: mockUpdate });
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("returns 401 when user is not authenticated", async () => {
    mockGetUser.mockResolvedValueOnce({
      data: { user: null },
      error: new Error("No session"),
    });

    const req = new Request("https://decajob.com/api/subscription/verify", {
      method: "POST",
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 503 when RAZORPAY_KEY_SECRET is missing", async () => {
    delete process.env.RAZORPAY_KEY_SECRET;

    const req = new Request("https://decajob.com/api/subscription/verify", {
      method: "POST",
      body: JSON.stringify({
        paymentId: "pay_1",
        subscriptionId: "sub_1",
        signature: "sig_1",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(503);
  });

  it("returns 400 when required verification fields are missing", async () => {
    const req = new Request("https://decajob.com/api/subscription/verify", {
      method: "POST",
      body: JSON.stringify({ paymentId: "pay_1" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("rejects tampered signatures with 400 and never updates Supabase", async () => {
    const req = new Request("https://decajob.com/api/subscription/verify", {
      method: "POST",
      body: JSON.stringify({
        paymentId: "pay_1",
        subscriptionId: "sub_1",
        signature: "0".repeat(64),
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("activates 30-day Pro subscription when Razorpay subscription HMAC matches", async () => {
    const signature = createHmac("sha256", "test_secret_123")
      .update("pay_valid_1|sub_valid_1")
      .digest("hex");

    const req = new Request("https://decajob.com/api/subscription/verify", {
      method: "POST",
      body: JSON.stringify({
        planType: "monthly",
        paymentId: "pay_valid_1",
        subscriptionId: "sub_valid_1",
        signature,
      }),
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toMatchObject({
      success: true,
      status: "active",
      planType: "monthly",
      durationDays: 30,
    });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        subscription_status: "active",
        razorpay_subscription_id: "sub_valid_1",
      })
    );
    expect(mockEq).toHaveBeenCalledWith("id", "user-123");
  });

  it("activates 14-day Sprint Pass when Razorpay order HMAC matches", async () => {
    const signature = createHmac("sha256", "test_secret_123")
      .update("order_sprint_1|pay_sprint_1")
      .digest("hex");

    const req = new Request("https://decajob.com/api/subscription/verify", {
      method: "POST",
      body: JSON.stringify({
        planType: "sprint_pass",
        orderId: "order_sprint_1",
        paymentId: "pay_sprint_1",
        signature,
      }),
    });
    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toMatchObject({
      success: true,
      status: "active",
      planType: "sprint_pass",
      durationDays: 14,
    });
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        subscription_status: "active",
      })
    );
    expect(mockEq).toHaveBeenCalledWith("id", "user-123");
  });
});
