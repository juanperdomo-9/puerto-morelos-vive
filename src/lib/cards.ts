import "server-only";
import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { and, count, desc, eq, gte, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { getCatalog } from "@/lib/catalog";
import type { Locale } from "@/i18n/routing";
import type { EmblemName } from "@/components/graphics/icons";

const { cards, holders, offers, businesses, redemptions, redeemAttempts, categories, cities } = schema;

// ------------------------------------------------------------- identifiers

// Crockford-style alphabet: no I, L, O, U, 0 or 1 — easy to read aloud
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Short public code printed on cards, e.g. PMV-7K3QX9 */
export const newCode = () => "PMV-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

/** 128-bit secret for the link / QR (22 url-safe characters) */
export const newToken = () => randomBytes(16).toString("base64url");

const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "23505";

/** Creates `quantity` cards, retrying the rare code collision */
export async function createCards(input: {
  quantity: number;
  source: "online" | "physical";
  status: "unassigned" | "active";
  batchId?: string;
  holderId?: string;
}) {
  const created: { id: string; code: string; token: string }[] = [];
  while (created.length < input.quantity) {
    const row = {
      code: newCode(),
      token: newToken(),
      source: input.source,
      status: input.status,
      batchId: input.batchId,
      holderId: input.holderId,
      activatedAt: input.status === "active" ? new Date() : null,
    };
    try {
      const [card] = await db.insert(cards).values(row).returning({ id: cards.id, code: cards.code, token: cards.token });
      created.push(card);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
    }
  }
  return created;
}

// ------------------------------------------------------------- card view

export type CardOffer = {
  id: string;
  title: string;
  terms: string;
  valueUsd: number;
  validUntil: string | null;
  usedAt: string | null;
};
export type CardPlace = {
  slug: string;
  name: string;
  city: { slug: string; name: string };
  category: string;
  emblem: EmblemName;
  mapsUrl: string;
  offers: CardOffer[];
};
export type CardView = {
  code: string;
  token: string;
  status: "unassigned" | "active" | "void";
  holderName: string;
  places: CardPlace[];
  savedUsd: number;
  totalUsd: number;
};

/**
 * Everything the passport page shows: live coupons from the catalog plus
 * this card's redemptions (including ones whose coupon has since expired).
 * Always read fresh — never cached — since it changes at the counter.
 */
export async function getCardView(token: string, locale: Locale): Promise<CardView | null> {
  if (!/^[A-Za-z0-9_-]{20,30}$/.test(token)) return null;
  const [row] = await db
    .select({ card: cards, holderName: holders.name })
    .from(cards)
    .leftJoin(holders, eq(holders.id, cards.holderId))
    .where(eq(cards.token, token))
    .limit(1);
  if (!row) return null;

  const [catalog, used] = await Promise.all([
    getCatalog(locale),
    db
      .select({
        offerId: redemptions.offerId,
        at: redemptions.redeemedAt,
        offer: offers,
        business: businesses,
        cityEs: cities.nameEs,
        cityEn: cities.nameEn,
        citySlug: cities.slug,
        catEs: categories.nameEs,
        catEn: categories.nameEn,
        icon: categories.iconKey,
      })
      .from(redemptions)
      .innerJoin(offers, eq(offers.id, redemptions.offerId))
      .innerJoin(businesses, eq(businesses.id, offers.businessId))
      .innerJoin(cities, eq(cities.id, businesses.cityId))
      .innerJoin(categories, eq(categories.id, businesses.categoryId))
      .where(and(eq(redemptions.cardId, row.card.id), isNull(redemptions.undoneAt))),
  ]);

  const usedAt = new Map(used.map((u) => [u.offerId, u.at.toISOString()]));
  const es = locale === "es";
  const places = new Map<string, CardPlace>();

  for (const b of catalog.businesses) {
    places.set(b.slug, {
      slug: b.slug,
      name: b.name,
      city: { slug: b.city.slug, name: b.city.name },
      category: b.category.name,
      emblem: b.category.emblem,
      mapsUrl: b.mapsUrl,
      offers: b.offers.map((o) => ({ ...o, usedAt: usedAt.get(o.id) ?? null })),
    });
  }
  // Used coupons that left the live catalog (expired, paused…) stay as history
  for (const u of used) {
    const place =
      places.get(u.business.slug) ??
      places
        .set(u.business.slug, {
          slug: u.business.slug,
          name: u.business.name,
          city: { slug: u.citySlug, name: es ? u.cityEs : u.cityEn },
          category: es ? u.catEs : u.catEn,
          emblem: u.icon as EmblemName,
          mapsUrl: u.business.mapsUrl,
          offers: [],
        })
        .get(u.business.slug)!;
    if (!place.offers.some((o) => o.id === u.offerId)) {
      place.offers.push({
        id: u.offer.id,
        title: (es ? u.offer.titleEs : u.offer.titleEn) || u.offer.titleEs,
        terms: (es ? u.offer.termsEs : u.offer.termsEn) || u.offer.termsEs,
        valueUsd: u.offer.valueUsd,
        validUntil: u.offer.validUntil,
        usedAt: u.at.toISOString(),
      });
    }
  }

  const list = [...places.values()].filter((p) => p.offers.length > 0);
  const all = list.flatMap((p) => p.offers);
  return {
    code: row.card.code,
    token: row.card.token,
    status: row.card.status,
    holderName: row.holderName ?? "",
    places: list,
    savedUsd: all.filter((o) => o.usedAt).reduce((s, o) => s + o.valueUsd, 0),
    totalUsd: all.reduce((s, o) => s + o.valueUsd, 0),
  };
}

// ------------------------------------------------------------ redemption

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export type RedeemResult =
  | { ok: true; redeemedAt: string }
  | { ok: false; reason: "card" | "offer" | "pin" | "locked" | "used" };

/** Loads a redeemable offer of an active card, with its business PIN */
async function context(token: string, offerId: string) {
  const [card] = await db.select().from(cards).where(eq(cards.token, token)).limit(1);
  if (!card || card.status !== "active") return { error: "card" as const };
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cancun" }).format(new Date());
  const [offer] = await db
    .select({ offer: offers, pin: businesses.pin, businessId: businesses.id, businessActive: businesses.active })
    .from(offers)
    .innerJoin(businesses, eq(businesses.id, offers.businessId))
    .where(eq(offers.id, offerId))
    .limit(1);
  if (!offer || !offer.offer.active || !offer.businessActive || (offer.offer.validUntil && offer.offer.validUntil < today)) {
    return { error: "offer" as const };
  }
  return { card, offer };
}

async function recentFailures(cardId: string) {
  const [r] = await db
    .select({ n: count() })
    .from(redeemAttempts)
    .where(and(eq(redeemAttempts.cardId, cardId), eq(redeemAttempts.success, false), gte(redeemAttempts.createdAt, new Date(Date.now() - WINDOW_MS))));
  return r.n;
}

const samePin = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * Checks the restaurant's PIN (and records the attempt). With `commit`
 * it also stamps the coupon, atomically: a coupon can be used once.
 */
export async function checkAndRedeem(token: string, offerId: string, pin: string, commit: boolean): Promise<RedeemResult> {
  const ctx = await context(token, offerId);
  if ("error" in ctx) return { ok: false, reason: ctx.error! };
  const { card, offer } = ctx;

  if ((await recentFailures(card.id)) >= MAX_FAILS) return { ok: false, reason: "locked" };

  const good = /^\d{4}$/.test(pin) && samePin(pin, offer.pin);
  await db.insert(redeemAttempts).values({ cardId: card.id, businessId: offer.businessId, success: good });
  if (!good) return { ok: false, reason: "pin" };

  const [already] = await db
    .select({ at: redemptions.redeemedAt })
    .from(redemptions)
    .where(and(eq(redemptions.cardId, card.id), eq(redemptions.offerId, offerId), isNull(redemptions.undoneAt)))
    .orderBy(desc(redemptions.redeemedAt))
    .limit(1);
  if (already) return { ok: false, reason: "used" };
  if (!commit) return { ok: true, redeemedAt: "" };

  try {
    const [r] = await db.insert(redemptions).values({ cardId: card.id, offerId }).returning({ at: redemptions.redeemedAt });
    return { ok: true, redeemedAt: r.at.toISOString() };
  } catch (e) {
    // Two taps at once: the partial unique index lets only one through
    if (isUniqueViolation(e)) return { ok: false, reason: "used" };
    throw e;
  }
}

// ------------------------------------------------------------- activation

/** Registers a physical card to the first person who scans it */
export async function activateCard(token: string, holder: { name: string; whatsapp: string; email: string }) {
  return db.transaction(async (tx) => {
    const [card] = await tx.select().from(cards).where(eq(cards.token, token)).for("update").limit(1);
    if (!card || card.status !== "unassigned") return false;
    const [h] = await tx.insert(holders).values(holder).returning({ id: holders.id });
    await tx.update(cards).set({ status: "active", holderId: h.id, activatedAt: new Date() }).where(eq(cards.id, card.id));
    return true;
  });
}
