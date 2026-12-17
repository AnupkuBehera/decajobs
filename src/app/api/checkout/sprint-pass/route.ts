import { NextResponse } from "next/server";
import { createClient as createServerClient } from "@/lib/supabase/server";
import { getSprintPassConfig } from "@/lib/subscription/payment-router";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Creates a one-time Razorpay Order for the 14-Day Job Sprint Pass (no auto-renewal).
 */
export async function POST(request: Request) {
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    let body: { countryCode?: string } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const config = getSprintPassConfig(body.countryCode);
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          error: "Razorpay Not Configured",
          message:
            "Sprint Pass checkout requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment secrets.",
        },
        { status: 503 }
      );
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const receipt = `sprint_${user.id.slice(0, 8)}_${Date.now()}`.slice(0, 40);

    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: config.amountMinor,
        currency: config.currency,
        receipt,
        notes: {
          user_id: user.id,
          user_email: user.email || "",
          plan_type: "sprint_pass",
          duration_days: String(config.durationDays),
          country: config.countryCode,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      console.error("[Sprint Pass] Razorpay Order creation failed:", errText);
      return NextResponse.json(
        { error: "Failed to initialize Sprint Pass checkout" },
        { status: 502 }
      );
    }

    const order = await rzpRes.json();

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      displayPrice: config.displayPrice,
      durationDays: config.durationDays,
    });
  } catch (err) {
    console.error("[Sprint Pass] Error:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
