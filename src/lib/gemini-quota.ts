import "server-only";

import { and, eq, like, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { rateLimits } from "@/db/schema";
import type { GenerateCardQuota, ModelSlotResult } from "@/lib/ai";
import { cooldownWindowStartMs } from "@/lib/gemini-cooldown";
import {
  parseModelChain,
  type GeminiModel,
} from "@/lib/gemini-models";
import { modelCaps, pacificDayKey } from "@/lib/gemini-quota-policy";
import { GEMINI_QUOTA_RETENTION_MS } from "@/lib/limits";
import { windowStartMs } from "@/lib/rate-limit-window";

const MODEL_KEY_PREFIX = "ai:model:";
const MINUTE_WINDOW_SECONDS = 60;

export async function reserveModelSlot(
  model: GeminiModel,
  isDemo: boolean,
): Promise<ModelSlotResult> {
  const nowMs = Date.now();
  const cooldownStart = new Date(cooldownWindowStartMs(nowMs));

  if (await isCoolingDown(model.id, cooldownStart)) return "cooldown";

  const { rpmCap, rpdCap } = modelCaps(model, isDemo);
  if (rpmCap < 1 || rpdCap < 1) return "exhausted";

  const minuteStart = new Date(windowStartMs(nowMs, MINUTE_WINDOW_SECONDS));
  const minuteAllowed = await incrementWindow(
    `${MODEL_KEY_PREFIX}${model.id}:minute`,
    minuteStart,
    rpmCap,
  );
  if (!minuteAllowed) return "exhausted";

  const day = pacificDayKey(nowMs);
  const dayAllowed = await incrementWindow(
    `${MODEL_KEY_PREFIX}${model.id}:day:${day}`,
    pacificDayWindowStart(day),
    rpdCap,
  );

  await cleanupOldModelWindows(nowMs);
  return dayAllowed ? "acquired" : "exhausted";
}

export async function markRateLimited(modelId: string): Promise<void> {
  const cooldownStart = new Date(cooldownWindowStartMs(Date.now()));

  await db
    .insert(rateLimits)
    .values({
      key: `${MODEL_KEY_PREFIX}${modelId}:cooldown`,
      windowStart: cooldownStart,
      count: 1,
    })
    .onConflictDoNothing({
      target: [rateLimits.key, rateLimits.windowStart],
    });
}

export function createGeminiQuota(isDemo: boolean): GenerateCardQuota {
  const chain = parseModelChain(process.env.GEMINI_MODELS);
  const models = new Map<string, GeminiModel>();

  if (chain.ok) {
    for (const model of chain.models) models.set(model.id, model);
  }

  return {
    acquire: async (modelId) => {
      const model = models.get(modelId);
      return model ? reserveModelSlot(model, isDemo) : "exhausted";
    },
    onRateLimited: async (modelId) => {
      await markRateLimited(modelId);
    },
  };
}

async function isCoolingDown(
  modelId: string,
  cooldownStart: Date,
): Promise<boolean> {
  const [row] = await db
    .select({ key: rateLimits.key })
    .from(rateLimits)
    .where(
      and(
        eq(rateLimits.key, `${MODEL_KEY_PREFIX}${modelId}:cooldown`),
        eq(rateLimits.windowStart, cooldownStart),
      ),
    )
    .limit(1);

  return row !== undefined;
}

async function incrementWindow(
  key: string,
  windowStart: Date,
  cap: number,
): Promise<boolean> {
  const [row] = await db
    .insert(rateLimits)
    .values({ key, windowStart, count: 1 })
    .onConflictDoUpdate({
      target: [rateLimits.key, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
      setWhere: lt(rateLimits.count, cap),
    })
    .returning({ count: rateLimits.count });

  return row !== undefined;
}

function pacificDayWindowStart(day: string): Date {
  const [year, month, dayOfMonth] = day.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, dayOfMonth));
}

async function cleanupOldModelWindows(nowMs: number): Promise<void> {
  const cutoff = new Date(nowMs - GEMINI_QUOTA_RETENTION_MS);

  await db
    .delete(rateLimits)
    .where(
      and(
        like(rateLimits.key, `${MODEL_KEY_PREFIX}%`),
        lt(rateLimits.windowStart, cutoff),
      ),
    )
    .catch(() => undefined);
}
