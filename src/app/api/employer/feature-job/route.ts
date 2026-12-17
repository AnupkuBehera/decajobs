import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "crypto";
import { getFeaturedJobConfig } from "@/lib/subscription/payment-router";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifyOrderSignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): boolean {
  const expectedHex = createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expectedHex, "utf8");
  if (sigBuf.length !== expBuf.length) {
    return false;
  }
  return timingSafeEqual(sigBuf, expBuf);
}

/**
 * Creates a Razorpay Order for a 30-day B2B Featured Job Boost.
 */
export async function POST(request: Request) {
  try {
    let body: {
      jobTitle?: string;
      companyName?: string;
      applicationLink?: string;
      countryCode?: string;
    } = {};

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload" },
        { status: 400 }
      );
    }

    const jobTitle = (body.jobTitle || "").trim();
    if (jobTitle.length < 3) {
      return NextResponse.json(
        { error: "A valid jobTitle is required to sponsor a listing." },
        { status: 400 }
      );
    }

    const config = getFeaturedJobConfig(body.countryCode);
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      return NextResponse.json(
        {
          error: "Razorpay Not Configured",
          message:
            "Featured Job checkout requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment secrets.",
        },
        { status: 503 }
      );
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const receipt = `feat_${Date.now()}`.slice(0, 40);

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
          plan_type: "featured_job_boost",
          job_title: jobTitle.slice(0, 120),
          company_name: (body.companyName || "").trim().slice(0, 80),
          application_link: (body.applicationLink || "").trim().slice(0, 200),
          duration_days: String(config.durationDays),
          country: config.countryCode,
        },
      }),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      console.error("[Featured Job] Razorpay Order creation failed:", errText);
      return NextResponse.json(
        { error: "Failed to initialize Featured Job checkout" },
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
    console.error("[Featured Job] POST Error:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

/**
 * Verifies a completed B2B Featured Job Boost payment via Razorpay HMAC-SHA256.
 */
export async function PUT(request: Request) {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json(
        { error: "Payment verification unavailable: gateway secret not configured." },
        { status: 503 }
      );
    }

    let body: {
      orderId?: string;
      paymentId?: string;
      signature?: string;
      jobTitle?: string;
    };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const { orderId, paymentId, signature, jobTitle } = body;
    if (!orderId || !paymentId || !signature) {
      return NextResponse.json(
        { error: "Missing required orderId, paymentId, or signature" },
        { status: 400 }
      );
    }

    if (!verifyOrderSignature(orderId, paymentId, signature, keySecret)) {
      return NextResponse.json(
        { error: "Invalid payment signature" },
        { status: 403 }
      );
    }

    const featuredUntil = new Date(
      Date.now() + 30 * 24 * 60 * 60 * 1000
    ).toISOString();

    return NextResponse.json({
      verified: true,
      featured: true,
      orderId,
      paymentId,
      jobTitle: jobTitle || null,
      featuredUntil,
    });
  } catch (err) {
    console.error("[Featured Job] PUT Error:", err);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
