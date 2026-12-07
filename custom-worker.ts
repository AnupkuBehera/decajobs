// @ts-expect-error -- generated at build time by @opennextjs/cloudflare
import handler from "./.open-next/worker.js";
// @ts-expect-error -- generated at build time by @opennextjs/cloudflare
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";

interface CronController {
  cron?: string;
  scheduledTime?: number;
}

interface WorkerEnv {
  CRON_SECRET?: string;
  [key: string]: unknown;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

/**
 * Custom Cloudflare Worker entrypoint wrapping OpenNext with a native `scheduled()` handler.
 * Executes hourly (`0 * * * *`) on Cloudflare's edge with zero GitHub Actions queue delay.
 */
async function runScheduledJobs(
  controller: CronController,
  env: WorkerEnv,
  ctx: WorkerExecutionContext
): Promise<void> {
  const cronSecret =
    typeof env.CRON_SECRET === "string"
      ? env.CRON_SECRET
      : process.env.CRON_SECRET || "";

  const headers: Record<string, string> = cronSecret
    ? { Authorization: `Bearer ${cronSecret}` }
    : {};

  let offset = 0;
  let hasMore = true;
  let iterations = 0;

  while (hasMore && iterations < 5) {
    iterations++;
    const digestReq = new Request(
      `https://decajob.com/api/cron/daily-digest?offset=${offset}&limit=10`,
      { method: "GET", headers }
    );

    try {
      // First batch runs directly in-process; overflow batches trigger fresh Worker invocations
      const res: Response =
        iterations === 1
          ? await handler.fetch(digestReq, env, ctx)
          : await fetch(digestReq);

      const text = await res.text();
      console.log(
        `[Cloudflare Cron ${controller.cron ?? "hourly"}] Batch #${iterations} (offset=${offset}) -> HTTP ${res.status}: ${text.slice(0, 300)}`
      );

      if (!res.ok) break;

      const parsed = JSON.parse(text) as { hasMore?: boolean; nextOffset?: number | null };
      if (parsed.hasMore && typeof parsed.nextOffset === "number") {
        offset = parsed.nextOffset;
      } else {
        hasMore = false;
      }
    } catch (err) {
      console.error(`[Cloudflare Cron] Digest batch #${iterations} error:`, err);
      break;
    }
  }

  // Once per day at 00:00 UTC, ping Supabase keep-alive to prevent free-tier inactivity pauses
  const scheduledHourUtc = controller.scheduledTime
    ? new Date(controller.scheduledTime).getUTCHours()
    : new Date().getUTCHours();

  if (scheduledHourUtc === 0) {
    try {
      const keepaliveReq = new Request("https://decajob.com/api/cron/keepalive?public=1", {
        method: "GET",
      });
      const res: Response = await handler.fetch(keepaliveReq, env, ctx);
      console.log(`[Cloudflare Cron] Keep-alive -> HTTP ${res.status}`);
    } catch (err) {
      console.error("[Cloudflare Cron] Keep-alive error:", err);
    }
  }
}

const worker = {
  fetch: handler.fetch,
  async scheduled(
    controller: CronController,
    env: WorkerEnv,
    ctx: WorkerExecutionContext
  ): Promise<void> {
    ctx.waitUntil(runScheduledJobs(controller, env, ctx));
  },
};

export default worker;
