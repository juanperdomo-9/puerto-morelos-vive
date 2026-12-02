import { sql } from "drizzle-orm";
import {
  bigserial,
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/*
 * Every table enables Row Level Security with no policies: Supabase's
 * public REST API (anon key) can read nothing. The app connects as the
 * database owner from the server only, which bypasses RLS.
 */

const id = () => uuid("id").primaryKey().defaultRandom();
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

// ---------------------------------------------------------------- catalog

export const cities = pgTable("cities", {
  id: id(),
  slug: text("slug").notNull().unique(),
  nameEs: text("name_es").notNull(),
  nameEn: text("name_en").notNull(),
  sort: integer("sort").notNull().default(0),
}).enableRLS();

export const categories = pgTable("categories", {
  id: id(),
  slug: text("slug").notNull().unique(),
  nameEs: text("name_es").notNull(),
  nameEn: text("name_en").notNull(),
  /** Line emblem drawn on stamps and coupon slots */
  iconKey: text("icon_key").notNull().default("faro"),
  sort: integer("sort").notNull().default(0),
}).enableRLS();

export const businesses = pgTable(
  "businesses",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    categoryId: uuid("category_id").notNull().references(() => categories.id),
    cityId: uuid("city_id").notNull().references(() => cities.id),
    taglineEs: text("tagline_es").notNull().default(""),
    taglineEn: text("tagline_en").notNull().default(""),
    /** "Why go": the guide text shown on the business page */
    guideEs: text("guide_es").notNull().default(""),
    guideEn: text("guide_en").notNull().default(""),
    address: text("address").notNull().default(""),
    mapsUrl: text("maps_url").notNull().default(""),
    instagram: text("instagram").notNull().default(""),
    whatsapp: text("whatsapp").notNull().default(""),
    photos: text("photos").array().notNull().default(sql`'{}'::text[]`),
    /**
     * 4-digit code the business types to mark a coupon as used. Stored in
     * clear on purpose: the team must be able to tell it to the business,
     * and hashing a 4-digit space adds no real protection. Abuse is
     * limited by the per-card attempt throttle instead.
     */
    pin: text("pin").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("businesses_city_category_idx").on(t.cityId, t.categoryId)],
).enableRLS();

export const offers = pgTable(
  "offers",
  {
    id: id(),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id, { onDelete: "cascade" }),
    titleEs: text("title_es").notNull(),
    titleEn: text("title_en").notNull(),
    termsEs: text("terms_es").notNull().default(""),
    termsEn: text("terms_en").notNull().default(""),
    /** Estimated value in whole US dollars, for "save up to USD X" */
    valueUsd: integer("value_usd").notNull().default(0),
    /** Last day the coupon can be used; null = no end date */
    validUntil: date("valid_until"),
    active: boolean("active").notNull().default(true),
    sort: integer("sort").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("offers_business_idx").on(t.businessId)],
).enableRLS();

// ------------------------------------------------------------------ cards

export const cardStatus = pgEnum("card_status", ["unassigned", "active", "void"]);
export const cardSource = pgEnum("card_source", ["online", "physical"]);

export const holders = pgTable("holders", {
  id: id(),
  name: text("name").notNull(),
  whatsapp: text("whatsapp").notNull().default(""),
  email: text("email").notNull().default(""),
  createdAt: createdAt(),
}).enableRLS();

export const admins = pgTable("admins", {
  id: id(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  active: boolean("active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: createdAt(),
}).enableRLS();

export const cardBatches = pgTable("card_batches", {
  id: id(),
  /** Who the batch is for, e.g. "Hotel Ojo de Agua" */
  label: text("label").notNull(),
  quantity: integer("quantity").notNull(),
  notes: text("notes").notNull().default(""),
  createdBy: uuid("created_by").references(() => admins.id),
  createdAt: createdAt(),
}).enableRLS();

export const cards = pgTable(
  "cards",
  {
    id: id(),
    /** Short public code printed on the card, e.g. PMV-7K3QX9 (support) */
    code: text("code").notNull().unique(),
    /** Long secret in the link/QR — whoever holds it can open the card */
    token: text("token").notNull().unique(),
    status: cardStatus("status").notNull().default("unassigned"),
    source: cardSource("source").notNull(),
    holderId: uuid("holder_id").references(() => holders.id),
    batchId: uuid("batch_id").references(() => cardBatches.id),
    activatedAt: timestamp("activated_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("cards_holder_idx").on(t.holderId), index("cards_batch_idx").on(t.batchId)],
).enableRLS();

export const redemptions = pgTable(
  "redemptions",
  {
    id: id(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id),
    offerId: uuid("offer_id")
      .notNull()
      .references(() => offers.id),
    redeemedAt: timestamp("redeemed_at", { withTimezone: true }).notNull().defaultNow(),
    /** Set when the team reverts a redemption made by mistake */
    undoneAt: timestamp("undone_at", { withTimezone: true }),
    undoneBy: uuid("undone_by").references(() => admins.id),
  },
  (t) => [
    // A coupon can be live-redeemed only once per card
    uniqueIndex("redemptions_once_idx").on(t.cardId, t.offerId).where(sql`${t.undoneAt} is null`),
    index("redemptions_offer_idx").on(t.offerId),
  ],
).enableRLS();

export const redeemAttempts = pgTable(
  "redeem_attempts",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id),
    businessId: uuid("business_id")
      .notNull()
      .references(() => businesses.id),
    success: boolean("success").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("redeem_attempts_card_time_idx").on(t.cardId, t.createdAt)],
).enableRLS();

// ----------------------------------------------------------------- sales

export const orderStatus = pgEnum("order_status", ["pending", "approved", "rejected", "cancelled"]);

export const orders = pgTable("orders", {
  id: id(),
  holderId: uuid("holder_id")
    .notNull()
    .references(() => holders.id),
  cardId: uuid("card_id").references(() => cards.id),
  amountMxn: integer("amount_mxn").notNull(),
  status: orderStatus("status").notNull().default("pending"),
  mpPreferenceId: text("mp_preference_id"),
  mpPaymentId: text("mp_payment_id").unique(),
  createdAt: createdAt(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
}).enableRLS();

// ------------------------------------------------- business applications

export const applicationStatus = pgEnum("application_status", ["new", "contacted", "approved", "discarded"]);

export const applications = pgTable("applications", {
  id: id(),
  businessName: text("business_name").notNull(),
  categoryText: text("category_text").notNull().default(""),
  cityId: uuid("city_id").references(() => cities.id),
  contactName: text("contact_name").notNull(),
  whatsapp: text("whatsapp").notNull().default(""),
  email: text("email").notNull().default(""),
  proposedOffer: text("proposed_offer").notNull().default(""),
  message: text("message").notNull().default(""),
  status: applicationStatus("status").notNull().default("new"),
  createdAt: createdAt(),
}).enableRLS();

// --------------------------------------------------------------- settings

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
}).enableRLS();
