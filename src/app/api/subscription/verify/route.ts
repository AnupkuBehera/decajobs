import { NextResponse } from "next/server";
import { createClient as createAuthClient } from "@/lib/supabase/server";
import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "crypto";

function verifyRazorpayHmac(payload: string, signature: string, secret: string): boolean {
  const expectedSignature = createHmac("sha256", secret)
    .update(payload)
    .digest("hex");

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expectedSignature, "utf8");
  if (sigBuf.length !== expBuf.length) {
    return false;
  }
  return timingSafeEqual(sigBuf, expBuf);
}

/**
 * POST /api/subscription/verify
 *
 * Strictly verifies Razorpay cryptographic signatures before activating Pro access:
 * - Subscription checkout: HMAC-SHA256(`${paymentId}|${subscriptionId}`) -> 30 days
 * - One-time Sprint Pass order: HMAC-SHA256(`${orderId}|${paymentId}`) -> 14 days
 */
export async function POST(request: Request) {
  try {
    const authClient = await createAuthClient();
    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let paymentId: string | undefined;
    let subscriptionId: string | undefined;
    let orderId: string | undefined;
    let signature: string | undefined;
    let planType: "monthly" | "sprint_pass" = "monthly";

    try {
      const body = await request.json();
      paymentId = body.paymentId;
      subscriptionId = body.subscriptionId;
      orderId = body.orderId;
      signature = body.signature;
      if (body.planType === "sprint_pass" || orderId) {
        planType = "sprint_pass";
      }
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json(
        {
          error: "Razorpay Not Configured",
          message: "RAZORPAY_KEY_SECRET is missing in the environment.",
        },
        { status: 503 }
      );
    }

    const targetEntityId = planType === "sprint_pass" ? orderId : subscriptionId;
    if (!paymentId || !targetEntityId || !signature) {
      return NextResponse.json(
        { error: "Missing paymentId, subscriptionId/orderId, or signature" },
        { status: 400 }
      );
    }

    const payload =
      planType === "sprint_pass"
        ? `${orderId}|${paymentId}`
        : `${paymentId}|${subscriptionId}`;

    if (!verifyRazorpayHmac(payload, signature, keySecret)) {
      console.error("[Subscription Verify] Signature mismatch for user:", user.id);
      return NextResponse.json(
        { error: "Invalid payment signature" },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Database service credentials missing" },
        { status: 503 }
      );
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey);
    const durationDays = planType === "sprint_pass" ? 14 : 30;

    const updateData: Record<string, unknown> = {
      subscription_status: "active",
      subscription_ends_at: new Date(
        Date.now() + durationDays * 24 * 60 * 60 * 1000
      ).toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (subscriptionId) {
      updateData.razorpay_subscription_id = subscriptionId;
    }

    const { error } = await supabase
      .from("candidates")
      .update(updateData)
      .eq("id", user.id);

    if (error) {
      console.error("[Subscription Verify] Failed to update candidate:", error);
      return NextResponse.json(
        { error: "Failed to activate subscription" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      status: "active",
      planType,
      durationDays,
    });
  } catch (error: any) {
    console.error("[Subscription Verify] Unhandled error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", message: error.message },
      { status: 500 }
    );
  }
}
