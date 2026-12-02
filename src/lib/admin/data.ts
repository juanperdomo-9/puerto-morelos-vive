import "server-only";
import { and, asc, count, desc, eq, isNull, sql, sum } from "drizzle-orm";
import { db, schema } from "@/db";

const { cities, categories, businesses, offers, redemptions, cards, orders, settings, admins } = schema;

// Live (not reverted) redemptions
const live = isNull(redemptions.undoneAt);

export const listCities = () => db.select().from(cities).orderBy(asc(cities.sort), asc(cities.nameEs));
export const listCategories = () => db.select().from(categories).orderBy(asc(categories.sort), asc(categories.nameEs));

export async function dashboardStats() {
  const [[activeCards], [sales], [used], [activeBusinesses], byBusiness] = await Promise.all([
    db.select({ n: count() }).from(cards).where(eq(cards.status, "active")),
    db.select({ n: count(), total: sum(orders.amountMxn) }).from(orders).where(eq(orders.status, "approved")),
    db.select({ n: count() }).from(redemptions).where(live),
    db.select({ n: count() }).from(businesses).where(eq(businesses.active, true)),
    db
      .select({ id: businesses.id, name: businesses.name, n: count(redemptions.id) })
      .from(redemptions)
      .innerJoin(offers, eq(offers.id, redemptions.offerId))
      .innerJoin(businesses, eq(businesses.id, offers.businessId))
      .where(live)
      .groupBy(businesses.id, businesses.name)
      .orderBy(desc(count(redemptions.id))),
  ]);
  return {
    activeCards: activeCards.n,
    sold: sales.n,
    revenueMxn: Number(sales.total ?? 0),
    redemptions: used.n,
    activeBusinesses: activeBusinesses.n,
    byBusiness,
  };
}

export async function listBusinesses(filter: { cityId?: string; categoryId?: string }) {
  const where = and(
    filter.cityId ? eq(businesses.cityId, filter.cityId) : undefined,
    filter.categoryId ? eq(businesses.categoryId, filter.categoryId) : undefined,
  );
  // Correlated counts keep this a single round trip
  return db
    .select({
      id: businesses.id,
      name: businesses.name,
      active: businesses.active,
      city: cities.nameEs,
      category: categories.nameEs,
      offers: sql<number>`(select count(*)::int from ${offers} where ${offers.businessId} = ${businesses.id})`,
      used: sql<number>`(select count(*)::int from ${redemptions} join ${offers} on ${offers.id} = ${redemptions.offerId} where ${offers.businessId} = ${businesses.id} and ${redemptions.undoneAt} is null)`,
    })
    .from(businesses)
    .innerJoin(cities, eq(cities.id, businesses.cityId))
    .innerJoin(categories, eq(categories.id, businesses.categoryId))
    .where(where)
    .orderBy(asc(businesses.name));
}

export async function getBusiness(id: string) {
  const [row] = await db.select().from(businesses).where(eq(businesses.id, id)).limit(1);
  return row ?? null;
}

export async function listOffers(businessId: string) {
  return db
    .select({
      offer: offers,
      uses: sql<number>`(select count(*)::int from ${redemptions} where ${redemptions.offerId} = ${offers.id} and ${redemptions.undoneAt} is null)`,
    })
    .from(offers)
    .where(eq(offers.businessId, businessId))
    .orderBy(asc(offers.sort), asc(offers.createdAt));
}

export async function getOffer(id: string) {
  const [row] = await db.select().from(offers).where(eq(offers.id, id)).limit(1);
  return row ?? null;
}

/**
 * Another active business in the same category and town, if any: the
 * model is one business per category and area (warning, not a block).
 */
export async function exclusivityClash(categoryId: string, cityId: string, exceptId?: string) {
  const [row] = await db
    .select({ name: businesses.name, category: categories.nameEs, city: cities.nameEs })
    .from(businesses)
    .innerJoin(categories, eq(categories.id, businesses.categoryId))
    .innerJoin(cities, eq(cities.id, businesses.cityId))
    .where(
      and(
        eq(businesses.categoryId, categoryId),
        eq(businesses.cityId, cityId),
        eq(businesses.active, true),
        exceptId ? sql`${businesses.id} <> ${exceptId}` : undefined,
      ),
    )
    .limit(1);
  return row ?? null;
}

export type SiteSettings = { cardPriceMxn: number; cardPriceUsd: number; contact: { name: string; whatsapp: string } };

export async function getSettings(): Promise<SiteSettings> {
  const rows = await db.select().from(settings);
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    cardPriceMxn: Number(map.card_price_mxn ?? 199),
    cardPriceUsd: Number(map.card_price_usd ?? 10),
    contact: (map.contact as SiteSettings["contact"]) ?? { name: "", whatsapp: "" },
  };
}

export const listAdmins = () =>
  db
    .select({ id: admins.id, name: admins.name, email: admins.email, active: admins.active, lastLoginAt: admins.lastLoginAt })
    .from(admins)
    .orderBy(asc(admins.name));
