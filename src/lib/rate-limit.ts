import "server-only";

import { and, eq, lt, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import { RATE_LIMIT_RETENTION_MS } from "@/lib/limits";
import { extractClientIp, windowStartMs } from "@/lib/rate-limit-window";

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<{ allowed: boolean }> {
  const now = Date.now();
  const windowStart = new Date(windowStartMs(now, windowSeconds));
  const cutoff = new Date(now - RATE_LIMIT_RETENTION_MS);

  const [row] = await db
    .insert(rateLimits)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });

  await db
    .delete(rateLimits)
    .where(and(eq(rateLimits.key, key), lt(rateLimits.windowStart, cutoff)))
    .catch(() => undefined);

  return { allowed: (row?.count ?? limit + 1) <= limit };
}

export async function getClientIp(): Promise<string> {
  const headerStore = await headers();
  return extractClientIp(headerStore.get("x-forwarded-for"));
}
