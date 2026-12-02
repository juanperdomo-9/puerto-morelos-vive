/**
 * Fictional restaurants for previewing the public site locally.
 * Refuses to run against anything but a local database.
 * Run: npm run db:seed-demo   (remove with: npm run db:seed-demo -- --remove)
 */
import { drizzle } from "drizzle-orm/postgres-js";
import { like } from "drizzle-orm";
import postgres from "postgres";
import * as schema from "../src/db/schema.ts";

try {
  process.loadEnvFile(".env.local");
} catch {}

const url = process.env.DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)[:/]/.test(url)) {
  console.error("✗ Demo data is only for a local database. Aborting.");
  process.exit(1);
}

const sql = postgres(url, { max: 1, onnotice: () => {} });
const db = drizzle(sql, { schema });
const SUFFIX = " (demo)";

type Perk = [es: string, en: string, usd: number];
const DEMO: { name: string; city: string; cat: string; tEs: string; tEn: string; gEs: string; gEn: string; perks: Perk[] }[] = [
  {
    name: "Cocina del Muelle", city: "puerto-morelos", cat: "restaurantes",
    tEs: "Pescado del día frente al faro", tEn: "Catch of the day by the lighthouse",
    gEs: "Pide el ceviche de la casa y siéntate en la terraza al atardecer, cuando vuelven las lanchas.",
    gEn: "Order the house ceviche and grab a terrace table at sunset, when the boats come back.",
    perks: [["Postre gratis con la cena", "Free dessert with dinner", 8], ["2x1 en margaritas", "2-for-1 margaritas", 7]],
  },
  {
    name: "Arrecife Azul", city: "puerto-morelos", cat: "tours",
    tEs: "Snorkel en el arrecife frente al muelle", tEn: "Snorkel the reef off the pier",
    gEs: "Sal temprano, cuando el agua está más clara. Las tortugas aparecen casi siempre.", gEn: "Go early, when the water is clearest. Turtles show up almost every time.",
    perks: [["10 % en la salida de snorkel", "10% off the snorkel trip", 6], ["Fotos submarinas de regalo", "Free underwater photos", 8]],
  },
  {
    name: "Café Manglar", city: "cancun", cat: "cafes",
    tEs: "Café de Chiapas tostado en casa", tEn: "Chiapas coffee roasted in-house", gEs: "", gEn: "",
    perks: [["2x1 en cafés fríos", "2-for-1 iced coffees", 5]],
  },
  {
    name: "Mezcal y Mar", city: "playa-del-carmen", cat: "bares",
    tEs: "Mezcales de autor a una cuadra del mar", tEn: "Craft mezcal a block from the sea", gEs: "", gEn: "",
    perks: [["Degustación de bienvenida", "Welcome tasting", 10]],
  },
  {
    name: "Jungla Verde", city: "tulum", cat: "bienestar",
    tEs: "Yoga y temazcal entre la selva", tEn: "Yoga and temazcal in the jungle",
    gEs: "La clase de las 8 es la más tranquila; quédate al temazcal del atardecer.", gEn: "The 8 a.m. class is the calmest; stay for the sunset temazcal.",
    perks: [["Clase de yoga de regalo", "Free yoga class", 15], ["15 % en temazcal", "15% off temazcal", 6]],
  },
  {
    name: "Trattoria Sargazo", city: "tulum", cat: "restaurantes",
    tEs: "Pasta fresca con producto local", tEn: "Fresh pasta, local produce", gEs: "", gEn: "",
    perks: [],
  },
];

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "") + "-demo";

try {
  await db.delete(schema.businesses).where(like(schema.businesses.name, `%${SUFFIX}`));
  if (process.argv.includes("--remove")) {
    console.log("✓ Demo data removed");
  } else {
    const cities = await db.select().from(schema.cities);
    const cats = await db.select().from(schema.categories);
    for (const d of DEMO) {
      const [b] = await db
        .insert(schema.businesses)
        .values({
          name: d.name + SUFFIX,
          slug: slug(d.name),
          cityId: cities.find((c) => c.slug === d.city)!.id,
          categoryId: cats.find((c) => c.slug === d.cat)!.id,
          taglineEs: d.tEs,
          taglineEn: d.tEn,
          guideEs: d.gEs,
          guideEn: d.gEn,
          pin: "1234",
        })
        .returning({ id: schema.businesses.id });
      for (const [i, [titleEs, titleEn, valueUsd]] of d.perks.entries()) {
        await db.insert(schema.offers).values({ businessId: b.id, titleEs, titleEn, valueUsd, sort: i, validUntil: "2027-06-30" });
      }
    }
    console.log(`✓ ${DEMO.length} demo restaurants`);
  }
} catch (error) {
  console.error("✗ Demo seed failed:", error);
  process.exitCode = 1;
} finally {
  await sql.end();
}
