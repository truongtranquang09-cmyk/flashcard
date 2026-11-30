"use server";

import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { decks } from "@/db/schema";
import type { ActionResult } from "@/lib/action-result";
import { requireUserId } from "@/lib/auth/session";
import { isUniqueViolation } from "@/lib/db-errors";
import { normalizeKey } from "@/lib/duplicates";
import { isUuid } from "@/lib/ids";
import {
  deckNameLengthError,
  MAX_DECKS_PER_USER,
} from "@/lib/limits";
import { countUserDecks, findOwnedDeck } from "@/lib/queries";

function readName(formData: FormData): string {
  const value = formData.get("name");
  return typeof value === "string" ? value.trim() : "";
}

function duplicateNameError(name: string): string {
  return `Đã có deck tên "${name}"`;
}

async function deckNameExists(
  userId: string,
  name: string,
  excludeId?: string,
): Promise<boolean> {
  const conditions = [
    eq(decks.userId, userId),
    sql`lower(btrim(${decks.name})) = ${normalizeKey(name)}`,
  ];
  if (excludeId) conditions.push(sql`${decks.id} <> ${excludeId}`);

  const [existing] = await db
    .select({ id: decks.id })
    .from(decks)
    .where(and(...conditions));
  return Boolean(existing);
}

export async function createDeck(formData: FormData): Promise<ActionResult> {
  const name = readName(formData);
  if (!name) return { ok: false, error: "Tên deck không được để trống." };

  const lengthError = deckNameLengthError(name);
  if (lengthError) return { ok: false, error: lengthError };

  const userId = await requireUserId();

  try {
    if ((await countUserDecks(userId)) >= MAX_DECKS_PER_USER) {
      return {
        ok: false,
        error: `Bạn đã đạt giới hạn ${MAX_DECKS_PER_USER} deck.`,
      };
    }

    if (await deckNameExists(userId, name)) {
      return { ok: false, error: duplicateNameError(name) };
    }

    await db.insert(decks).values({ userId, name });
    revalidatePath("/");
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: duplicateNameError(name) };
    }
    return { ok: false, error: "Không tạo được deck. Hãy thử lại." };
  }
}

export async function updateDeck(formData: FormData): Promise<ActionResult> {
  const id = String(formData.get("id") ?? "");
  const name = readName(formData);

  if (!isUuid(id)) return { ok: false, error: "Deck không tồn tại." };
  if (!name) return { ok: false, error: "Tên deck không được để trống." };

  const lengthError = deckNameLengthError(name);
  if (lengthError) return { ok: false, error: lengthError };

  const userId = await requireUserId();

  try {
    const existing = await findOwnedDeck(userId, id);
    if (!existing) return { ok: false, error: "Deck không tồn tại." };

    if (await deckNameExists(userId, name, id)) {
      return { ok: false, error: duplicateNameError(name) };
    }

    await db
      .update(decks)
      .set({ name })
      .where(and(eq(decks.id, id), eq(decks.userId, userId)));
    revalidatePath("/");
    revalidatePath(`/decks/${id}`);
    return { ok: true };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: duplicateNameError(name) };
    }
    return { ok: false, error: "Không cập nhật được deck. Hãy thử lại." };
  }
}

export async function deleteDeck(id: string): Promise<ActionResult> {
  if (!isUuid(id)) return { ok: false, error: "Deck không tồn tại." };

  const userId = await requireUserId();

  try {
    const existing = await findOwnedDeck(userId, id);
    if (!existing) return { ok: false, error: "Deck không tồn tại." };

    await db
      .delete(decks)
      .where(and(eq(decks.id, id), eq(decks.userId, userId)));
    revalidatePath("/");
    return { ok: true };
  } catch {
    return { ok: false, error: "Không xóa được deck. Hãy thử lại." };
  }
}
