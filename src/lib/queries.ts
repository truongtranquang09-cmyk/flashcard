import "server-only";

import { and, count, eq } from "drizzle-orm";
import { db } from "@/db";
import { cards, decks } from "@/db/schema";
import { isUuid } from "@/lib/ids";

export type OwnedDeck = {
  id: string;
  name: string;
};

export type OwnedCard = {
  id: string;
  deckId: string;
};

export async function findOwnedDeck(
  userId: string,
  deckId: string,
): Promise<OwnedDeck | null> {
  if (!isUuid(deckId)) return null;

  const [deck] = await db
    .select({ id: decks.id, name: decks.name })
    .from(decks)
    .where(and(eq(decks.id, deckId), eq(decks.userId, userId)));

  return deck ?? null;
}

export async function findOwnedCard(
  userId: string,
  cardId: string,
): Promise<OwnedCard | null> {
  if (!isUuid(cardId)) return null;

  const [card] = await db
    .select({ id: cards.id, deckId: cards.deckId })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(and(eq(cards.id, cardId), eq(decks.userId, userId)));

  return card ?? null;
}

export async function countUserDecks(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(decks)
    .where(eq(decks.userId, userId));

  return row?.total ?? 0;
}

export async function countUserCards(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(eq(decks.userId, userId));

  return row?.total ?? 0;
}
