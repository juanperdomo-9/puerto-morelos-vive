/**
 * Idempotent base data: towns, categories, default settings and the first
 * admin (from ADMIN_EMAIL / ADMIN_NAME / ADMIN_PASSWORD). Safe to re-run.
 * Run: npm run db:seed
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema.ts";
import { hashPassword } from "../src/lib/auth/password.ts";

try {
  process.loadEnvFile(".env.local");
} catch {}

const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
const sql = postgres(url, { max: 1, onnotice: () => {} });
const db = drizzle(sql, { schema });

const CITIES = [
  { slug: "puerto-morelos", nameEs: "Puerto Morelos", nameEn: "Puerto Morelos", sort: 1 },
  { slug: "cancun", nameEs: "Cancún", nameEn: "Cancún", sort: 2 },
  { slug: "playa-del-carmen", nameEs: "Playa del Carmen", nameEn: "Playa del Carmen", sort: 3 },
  { slug: "tulum", nameEs: "Tulum", nameEn: "Tulum", sort: 4 },
];

// For now the passport is restaurants only: categories are cuisine types
// (exclusivity is one restaurant per cuisine and town). Editable in Ajustes.
const CATEGORIES = [
  { slug: "mariscos", nameEs: "Mariscos", nameEn: "Seafood", iconKey: "ola", sort: 1 },
  { slug: "mexicana", nameEs: "Cocina mexicana", nameEn: "Mexican", iconKey: "plato", sort: 2 },
  { slug: "internacional", nameEs: "Internacional", nameEn: "International", iconKey: "brujula", sort: 3 },
  { slug: "cafe", nameEs: "Café y panadería", nameEn: "Café & bakery", iconKey: "taza", sort: 4 },
  { slug: "bar", nameEs: "Bar y coctelería", nameEn: "Bar & cocktails", iconKey: "copa", sort: 5 },
  { slug: "saludable", nameEs: "Saludable", nameEn: "Healthy", iconKey: "loto", sort: 6 },
];

const SETTINGS: { key: string; value: unknown }[] = [
  { key: "card_price_mxn", value: 199 },
  { key: "card_price_usd", value: 10 },
  { key: "contact", value: { name: "Noelia Chua", whatsapp: "" } },
];

try {
  await db.insert(schema.cities).values(CITIES).onConflictDoNothing();
  await db.insert(schema.categories).values(CATEGORIES).onConflictDoNothing();
  await db.insert(schema.settings).values(SETTINGS).onConflictDoNothing();

  const { ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD } = process.env;
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    await db
      .insert(schema.admins)
      .values({
        email: ADMIN_EMAIL.trim().toLowerCase(),
        name: ADMIN_NAME || "Equipo",
        passwordHash: await hashPassword(ADMIN_PASSWORD),
      })
      .onConflictDoNothing();
    console.log(`✓ Admin ready: ${ADMIN_EMAIL}`);
  } else {
    console.log("· ADMIN_EMAIL / ADMIN_PASSWORD not set — no admin created");
  }
  console.log("✓ Seed complete");
} catch (error) {
  console.error("✗ Seed failed:", error);
  process.exitCode = 1;
} finally {
  await sql.end();
}
