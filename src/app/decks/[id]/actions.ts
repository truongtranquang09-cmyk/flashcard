"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { cards, users } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { generateCard, type GeneratedCard } from "@/lib/ai";
import { requireUserId } from "@/lib/auth/session";
import { isUniqueViolation } from "@/lib/db-errors";
import { normalizeKey } from "@/lib/duplicates";
import { normalizeEmail } from "@/lib/email";
import { createGeminiQuota } from "@/lib/gemini-quota";
import { isUuid } from "@/lib/ids";
import {
  AI_MAX_PER_DAY_PER_USER,
  AI_MAX_PER_HOUR_PER_USER,
  cardLengthError,
  DEMO_AI_PER_DAY,
  DEMO_AI_PER_HOUR,
  MAX_CARDS_PER_USER,
  RATE_LIMIT_ONE_DAY_SECONDS,
  RATE_LIMIT_ONE_HOUR_SECONDS,
} from "@/lib/limits";
import { countUserCards, findOwnedCard, findOwnedDeck } from "@/lib/queries";
import { checkRateLimit } from "@/lib/rate-limit";

const AI_RATE_LIMIT_ERROR =
  "Bạn đã dùng hết lượt tạo thẻ bằng AI. Hãy thử lại sau ít phút.";

export type GenerateCardActionResult =
  | { ok: true; card: GeneratedCard }
  | { ok: false; error: string };

export async function generateCardFromWord(
  word: string,
): Promise<GenerateCardActionResult> {
  const userId = await requireUserId();

  try {
    const [user] = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId));

    if (!user) return { ok: false, error: "Không tìm thấy tài khoản." };

    const isDemo = isDemoAccount(user.email);
    const hourlyLimit = isDemo ? DEMO_AI_PER_HOUR : AI_MAX_PER_HOUR_PER_USER;
    const dailyLimit = isDemo ? DEMO_AI_PER_DAY : AI_MAX_PER_DAY_PER_USER;

    const hourly = await checkRateLimit(
      `ai:user:${userId}:hour`,
      hourlyLimit,
      RATE_LIMIT_ONE_HOUR_SECONDS,
    );
    if (!hourly.allowed) return { ok: false, error: AI_RATE_LIMIT_ERROR };

    const daily = await checkRateLimit(
      `ai:user:${userId}:day`,
      dailyLimit,
      RATE_LIMIT_ONE_DAY_SECONDS,
    );
    if (!daily.allowed) return { ok: false, error: AI_RATE_LIMIT_ERROR };

    return await generateCard(word, createGeminiQuota(isDemo));
  } catch {
    return { ok: false, error: "Không tạo được thẻ bằng AI. Hãy thử lại." };
  }
}

function isDemoAccount(email: string): boolean {
  const demoEmail = process.env.DEMO_USER_EMAIL;
  if (!demoEmail?.trim()) return false;
  return normalizeEmail(email) === normalizeEmail(demoEmail);
}

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function readOptionalText(formData: FormData, key: string): string | null {
  return readText(formData, key) || null;
}

function duplicateFrontError(front: string): string {
  return `Từ "${front}" đã có trong deck này.`;
}

async function frontExistsInDeck(
  deckId: string,
  front: string,
  excludeId?: string,
): Promise<boolean> {
  const conditions = [
    eq(cards.deckId, deckId),
    sql`lower(btrim(${cards.front})) = ${normalizeKey(front)}`,
  ];
  if (excludeId) conditions.push(sql`${cards.id} <> ${excludeId}`);

  const [existing] = await db
    .select({ id: cards.id })
    .from(cards)
    .where(and(...conditions));
  return Boolean(existing);
}

export async function createCard(formData: FormData): Promise<ActionResult> {
  const deckId = String(formData.get("deckId") ?? "");
  const front = readText(formData, "front");
  const reading = readOptionalText(formData, "reading");
  const back = readText(formData, "back");
  const example = readOptionalText(formData, "example");
  const exampleVi = readOptionalText(formData, "exampleVi");

  if (!isUuid(deckId)) return { ok: false, error: "Deck không tồn tại." };
  if (!front || !back) {
    return { ok: false, error: "Mặt trước và nghĩa không được để trống." };
  }

  const lengthError = cardLengthError({
    front,
    reading,
    back,
    example,
    exampleVi,
  });
  if (lengthError) return { ok: false, error: lengthError };

  const userId = await requireUserId();

  try {
    const deck = await findOwnedDeck(userId, deckId);
    if (!deck) return { ok: false, error: "Deck không tồn tại." };

    if ((await countUserCards(userId)) >= MAX_CARDS_PER_USER) {
      return {
        ok: false,
        error: `Bạn đã đạt giới hạn ${MAX_CARDS_PER_USER} thẻ.`,
      };
    }

    if (await frontExistsInDeck(deck.id, front)) {
      return { ok: false, error: duplicateFrontError(front) };
    }

    await db.insert(cards).values({
      deckId: deck.id,
      front,
      back,
      reading,
      example,
      exampleVi,
    });

    revalidatePath(`/decks/${deck.id}`);
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: duplicateFrontError(front) };
    }
    return { ok: false, error: "Không thêm được thẻ. Hãy thử lại." };
  }
}

export async function updateCard(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const front = readText(formData, "front");
  const reading = readOptionalText(formData, "reading");
  const back = readText(formData, "back");
  const example = readOptionalText(formData, "example");
  const exampleVi = readOptionalText(formData, "exampleVi");

  if (!isUuid(id)) return { ok: false, error: "Thẻ không tồn tại." };
  if (!front || !back) {
    return { ok: false, error: "Mặt trước và nghĩa không được để trống." };
  }

  const lengthError = cardLengthError({
    front,
    reading,
    back,
    example,
    exampleVi,
  });
  if (lengthError) return { ok: false, error: lengthError };

  const userId = await requireUserId();

  try {
    const existing = await findOwnedCard(userId, id);
    if (!existing) return { ok: false, error: "Thẻ không tồn tại." };

    if (await frontExistsInDeck(existing.deckId, front, id)) {
      return { ok: false, error: duplicateFrontError(front) };
    }

    await db
      .update(cards)
      .set({
        front,
        back,
        reading,
        example,
        exampleVi,
      })
      .where(eq(cards.id, existing.id));

    revalidatePath(`/decks/${existing.deckId}`);
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: duplicateFrontError(front) };
    }
    return { ok: false, error: "Không cập nhật được thẻ. Hãy thử lại." };
  }
}

export async function deleteCard(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: "Thẻ không tồn tại." };

  const userId = await requireUserId();

  try {
    const existing = await findOwnedCard(userId, id);
    if (!existing) return { ok: false, error: "Thẻ không tồn tại." };

    await db.delete(cards).where(eq(cards.id, existing.id));
    revalidatePath(`/decks/${existing.deckId}`);
    revalidatePath("/");
    return { ok: true };
  } catch {
    return { ok: false, error: "Không xóa được thẻ. Hãy thử lại." };
  }
}
