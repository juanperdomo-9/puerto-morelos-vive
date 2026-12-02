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

// Business types (exclusivity is one business per type and town). Editable in Ajustes.
const CATEGORIES = [
  { slug: "restaurantes", nameEs: "Restaurantes", nameEn: "Restaurants", iconKey: "plato", sort: 1 },
  { slug: "cafes", nameEs: "Cafés", nameEn: "Cafés", iconKey: "taza", sort: 2 },
  { slug: "bares", nameEs: "Bares", nameEn: "Bars", iconKey: "copa", sort: 3 },
  { slug: "tours", nameEs: "Tours y actividades", nameEn: "Tours & activities", iconKey: "brujula", sort: 4 },
  { slug: "bienestar", nameEs: "Bienestar", nameEn: "Wellness", iconKey: "loto", sort: 5 },
  { slug: "tiendas", nameEs: "Tiendas", nameEn: "Shops", iconKey: "bolsa", sort: 6 },
];

// An earlier version seeded cuisine types; they go unless a business already uses one
const LEGACY_CATEGORIES = ["mariscos", "mexicana", "internacional", "cafe", "bar", "saludable"];

const SETTINGS: { key: string; value: unknown }[] = [
  { key: "card_price_mxn", value: 199 },
  { key: "card_price_usd", value: 10 },
  { key: "contact", value: { name: "Noelia Chua", whatsapp: "" } },
];

try {
  await db.insert(schema.cities).values(CITIES).onConflictDoNothing();
  await db.insert(schema.categories).values(CATEGORIES).onConflictDoNothing();
  await sql`delete from categories c where c.slug in ${sql(LEGACY_CATEGORIES)}
    and not exists (select 1 from businesses b where b.category_id = c.id)`;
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
