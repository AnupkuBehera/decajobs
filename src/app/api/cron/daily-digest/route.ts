import { NextResponse, type NextRequest } from "next/server";
import { fetchActiveCandidates, type ActiveCandidateWithProfile } from "@/inngest/functions/helpers/fetch-candidates";
import {
  sendDigestForCandidate,
  fetchEligibleJobs,
  type JobListingFull,
} from "@/inngest/functions/helpers/send-candidate-digest";
import { fetchFastCuratedJobs } from "@/lib/external-jobs";
import { verifyAdmin } from "@/lib/admin";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get("Authorization");
  const querySecret =
    request.nextUrl.searchParams.get("secret") ||
    request.nextUrl.searchParams.get("key");
  const cronSecret = process.env.CRON_SECRET;

  const isBearerMatch = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  const isQueryMatch = Boolean(cronSecret && querySecret === cronSecret);
  const isAuthorizedCron = isBearerMatch || isQueryMatch;

  let isAdmin = false;
  if (!isAuthorizedCron) {
    try {
      const adminUser = await verifyAdmin();
      isAdmin = !!adminUser;
    } catch {
      isAdmin = false;
    }
  }

  const testEmail = request.nextUrl.searchParams.get("test_email");

  // If server has no CRON_SECRET configured and request is not admin session or test mode
  if (!cronSecret && !isAdmin && !testEmail) {
    return NextResponse.json(
      {
        error: "Server configuration error: CRON_SECRET is not configured on Cloudflare Workers.",
        hint: "Run 'npx wrangler secret put CRON_SECRET' or configure in Cloudflare Dashboard.",
      },
      { status: 500 }
    );
  }

  // Reject unauthorized calls if not cron, not admin, and not test mode
  if (!isAuthorizedCron && !isAdmin) {
    if (!testEmail) {
      return NextResponse.json(
        {
          error: "Unauthorized. Provide Authorization: Bearer <CRON_SECRET> header, ?secret=<CRON_SECRET> query param, or log in as admin.",
        },
        { status: 401 }
      );
    }
  }

  try {
    // Pre-flight check for database credentials
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
      return NextResponse.json(
        {
          authenticated: true,
          status: "misconfigured",
          error: "Database credentials missing in runtime environment",
          details:
            "NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured on Cloudflare Workers.",
          hint: "Upload them to Cloudflare Workers via 'npx wrangler secret put <KEY>' or run scripts/sync-secrets-cloudflare.ps1.",
        },
        { status: 503 }
      );
    }

    // 1. One-click Live Test Mode (Sends an immediate 10-job digest to a specified test address)
    if (testEmail) {
      const emailTrimmed = testEmail.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(emailTrimmed)) {
        return NextResponse.json({ error: "Invalid test_email address" }, { status: 400 });
      }

      console.log(`[daily-digest] Dispatching test digest to: ${emailTrimmed}`);

      const testCandidate: ActiveCandidateWithProfile = {
        id: "00000000-0000-0000-0000-000000000000",
        email: emailTrimmed,
        preferred_delivery_time: "07:00",
        timeZone: "UTC",
        profile: {
          target_titles: ["Software Engineer", "Full Stack Developer", "AI Engineer"],
          skills: ["TypeScript", "React", "Node.js", "Python", "Cloud"],
          location: "Remote",
        },
      };

      const testResult = await sendDigestForCandidate(testCandidate);
      return NextResponse.json({
        message: `Test daily digest processed for ${emailTrimmed}`,
        recipient: emailTrimmed,
        result: testResult,
      });
    }

    // 2. Production Batch Digest Mode with Cloudflare-safe batching & pagination
    const force = request.nextUrl.searchParams.get("force") === "true";
    const candidates = await fetchActiveCandidates(!force);

    if (!candidates || candidates.length === 0) {
      const now = new Date();
      const istTime = new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata",
        dateStyle: "medium",
        timeStyle: "medium",
        hour12: true,
      }).format(now);

      return NextResponse.json({
        message: "No active candidates in the current delivery window. Skipping.",
        triggered: 0,
        checkedAtUtc: now.toISOString(),
        istTime,
        hint: "Use ?force=true to dispatch to all active candidates regardless of local hour.",
      });
    }

    const MAX_CANDIDATES_PER_INVOCATION = 10;
    const offsetParam = parseInt(request.nextUrl.searchParams.get("offset") || "0", 10);
    const offset = Number.isNaN(offsetParam) || offsetParam < 0 ? 0 : offsetParam;
    const limitParam = parseInt(
      request.nextUrl.searchParams.get("limit") || String(MAX_CANDIDATES_PER_INVOCATION),
      10
    );
    const limit =
      Number.isNaN(limitParam) || limitParam <= 0
        ? MAX_CANDIDATES_PER_INVOCATION
        : Math.min(limitParam, MAX_CANDIDATES_PER_INVOCATION);

    const batch = candidates.slice(offset, offset + limit);
    const hasMore = offset + batch.length < candidates.length;
    const remaining = Math.max(0, candidates.length - (offset + batch.length));

    console.log(
      `[daily-digest] Starting Cloudflare-safe digest run for batch ${offset + 1}-${offset + batch.length} of ${candidates.length} candidates...`
    );

    // Preload eligible database jobs once to avoid redundant queries across candidate batch
    let preloadedDbJobs: JobListingFull[] = [];
    try {
      const supabase = createClient(supabaseUrl, supabaseKey);
      preloadedDbJobs = await fetchEligibleJobs(supabase);
    } catch (preloadErr: any) {
      console.warn("[daily-digest] Job preloading notice:", preloadErr.message);
    }

    // Preload fast curated external jobs (Jobicy + Himalayas) in 2 lean subrequests (safe under Cloudflare 50 subrequest limit)
    let preloadedExternalJobs: JobListingFull[] = [];
    try {
      const primaryTitle = candidates[0]?.profile?.target_titles?.[0] || "developer";
      const extJobs = await fetchFastCuratedJobs(primaryTitle);

      preloadedExternalJobs = extJobs.map((ej) => ({
        id: ej.id,
        title: ej.title,
        description: ej.description,
        location: ej.location,
        application_link: ej.applicationLink,
        createdAt: ej.postedAt || new Date().toISOString(),
      }));

      console.log(
        `[daily-digest] Preloaded ${preloadedExternalJobs.length} fast curated external jobs (Jobicy + Himalayas)`
      );
    } catch (extPreloadErr: any) {
      console.warn("[daily-digest] External jobs preloading notice:", extPreloadErr.message);
    }

    // Process candidates sequentially with a pacing delay (350ms) to respect Resend's 2 req/sec rate limit
    const results: Array<{ id: string; email: string; success: boolean; error?: string }> = [];

    for (let i = 0; i < batch.length; i++) {
      const candidate = batch[i];
      try {
        const res = await sendDigestForCandidate(candidate, preloadedDbJobs, preloadedExternalJobs);
        results.push({
          id: candidate.id,
          email: candidate.email,
          success: res.success,
          error: res.reason,
        });
      } catch (candidateErr: any) {
        results.push({
          id: candidate.id,
          email: candidate.email,
          success: false,
          error: candidateErr.message,
        });
      }

      // Pacing delay between emails (except after the final candidate in this batch)
      if (i < batch.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 350));
      }
    }

    const successfulCount = results.filter((r) => r.success).length;

    return NextResponse.json({
      message: `Processed digest generation for ${batch.length} candidates (batch ${offset + 1}-${offset + batch.length} of ${candidates.length}).`,
      triggered: batch.length,
      successCount: successfulCount,
      totalInWindow: candidates.length,
      offset,
      limit,
      hasMore,
      remaining,
      nextOffset: hasMore ? offset + batch.length : null,
      details: results,
    });
  } catch (error: any) {
    console.error("[Cron Orchestrator] Critical failure:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
