import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, eq, gte, isNull, or } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Locale } from "@/i18n/routing";
import type { EmblemName } from "@/components/graphics/icons";

/*
 * Public read model of the catalog. Raw rows (both languages) are cached
 * under the "catalog" tag, which every panel mutation expires with
 * updateTag("catalog"); localisation happens after the cache.
 */

const { cities, categories, businesses, offers, settings } = schema;

/** Today in Quintana Roo, as YYYY-MM-DD (coupons expire at local midnight) */
const todayInCancun = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cancun" }).format(new Date());

async function loadCatalog() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours"); // also lets expired coupons drop off without a deploy

  const today = todayInCancun();
  const [cityRows, categoryRows, businessRows, offerRows] = await Promise.all([
    db.select().from(cities).orderBy(asc(cities.sort), asc(cities.nameEs)),
    db.select().from(categories).orderBy(asc(categories.sort), asc(categories.nameEs)),
    db.select().from(businesses).where(eq(businesses.active, true)).orderBy(asc(businesses.name)),
    db
      .select()
      .from(offers)
      .where(and(eq(offers.active, true), or(isNull(offers.validUntil), gte(offers.validUntil, today))))
      .orderBy(asc(offers.sort), asc(offers.createdAt)),
  ]);
  return { cityRows, categoryRows, businessRows, offerRows };
}

async function loadSettings() {
  "use cache";
  cacheTag("catalog");
  cacheLife("hours");

  const rows = await db.select().from(settings);
  return Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, unknown>;
}

// ------------------------------------------------------------ public types

export type Place = { id: string; slug: string; name: string };
export type Category = Place & { emblem: EmblemName };
export type Offer = { id: string; title: string; terms: string; valueUsd: number; validUntil: string | null };
export type Business = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  guide: string;
  address: string;
  mapsUrl: string;
  instagram: string;
  whatsapp: string;
  photos: string[];
  city: Place;
  category: Category;
  offers: Offer[];
};

const pick = <T extends Record<string, unknown>>(row: T, field: string, locale: Locale) =>
  String(row[`${field}${locale === "es" ? "Es" : "En"}`] ?? "");

/** Towns, categories and visible businesses (each with its live coupons) */
export async function getCatalog(locale: Locale) {
  const { cityRows, categoryRows, businessRows, offerRows } = await loadCatalog();

  const cityById = new Map(cityRows.map((c) => [c.id, { id: c.id, slug: c.slug, name: pick(c, "name", locale) }]));
  const categoryById = new Map(
    categoryRows.map((c) => [c.id, { id: c.id, slug: c.slug, name: pick(c, "name", locale), emblem: c.iconKey as EmblemName }]),
  );

  const list: Business[] = businessRows.map((b) => ({
    id: b.id,
    slug: b.slug,
    name: b.name,
    // English falls back to Spanish while a translation is missing
    tagline: pick(b, "tagline", locale) || b.taglineEs,
    guide: pick(b, "guide", locale) || b.guideEs,
    address: b.address,
    mapsUrl: b.mapsUrl,
    instagram: b.instagram,
    whatsapp: b.whatsapp,
    photos: b.photos,
    city: cityById.get(b.cityId)!,
    category: categoryById.get(b.categoryId)!,
    offers: offerRows
      .filter((o) => o.businessId === b.id)
      .map((o) => ({
        id: o.id,
        title: pick(o, "title", locale) || o.titleEs,
        terms: pick(o, "terms", locale) || o.termsEs,
        valueUsd: o.valueUsd,
        validUntil: o.validUntil,
      })),
  }));

  // Only towns and categories that actually have something to show
  const used = (key: "city" | "category") => new Set(list.map((b) => b[key].slug));
  const liveCities = [...cityById.values()].filter((c) => used("city").has(c.slug));
  return {
    businesses: list,
    cities: liveCities,
    /** Towns with partner places as prose ("Puerto Morelos y Cancún"); null while there are none */
    zones: liveCities.length
      ? new Intl.ListFormat(locale === "es" ? "es-MX" : "en-US", { type: "conjunction" }).format(liveCities.map((c) => c.name))
      : null,
    categories: [...categoryById.values()].filter((c) => used("category").has(c.slug)),
    allCities: [...cityById.values()],
    allCategories: [...categoryById.values()],
    /** Sum of every live coupon: the "save up to USD X" figure */
    totalValueUsd: list.reduce((sum, b) => sum + b.offers.reduce((s, o) => s + o.valueUsd, 0), 0),
  };
}

export async function getBusinessBySlug(locale: Locale, slug: string) {
  const { businesses: list } = await getCatalog(locale);
  return list.find((b) => b.slug === slug) ?? null;
}

export type PublicSettings = {
  priceMxn: number;
  priceUsd: number;
  contact: { name: string; whatsapp: string };
};

export async function getPublicSettings(): Promise<PublicSettings> {
  const map = await loadSettings();
  const contact = (map.contact as PublicSettings["contact"]) ?? { name: "", whatsapp: "" };
  return {
    priceMxn: Number(map.card_price_mxn ?? 199),
    priceUsd: Number(map.card_price_usd ?? 10),
    contact,
  };
}
