"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { fieldErrors, type ActionState } from "@/lib/admin/action-state";
import { adminT } from "@/lib/admin/i18n";
import { exclusivityClash } from "@/lib/admin/data";
import { SLUG_RE, slugify } from "@/lib/slug";
import { isStorageConfigured, removeBusinessPhotos, uploadBusinessPhoto } from "@/lib/storage";

/** Cache tag of everything the public site reads from the catalog */
const CATALOG = "catalog";

const req = () => adminT("common.required");
const bad = () => adminT("common.invalid");

const Business = z.object({
  name: z.string().trim().min(1, req()).max(120, bad()),
  slug: z.string().trim().toLowerCase().refine((s) => s === "" || SLUG_RE.test(s), bad()),
  cityId: z.uuid(req()),
  categoryId: z.uuid(req()),
  taglineEs: z.string().trim().max(140, bad()),
  taglineEn: z.string().trim().max(140, bad()),
  guideEs: z.string().trim().max(2000, bad()),
  guideEn: z.string().trim().max(2000, bad()),
  address: z.string().trim().max(200, bad()),
  mapsUrl: z.union([z.literal(""), z.url(bad())]),
  instagram: z
    .string()
    .trim()
    .transform((s) => s.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, ""))
    .refine((s) => /^[A-Za-z0-9._]{0,30}$/.test(s), bad()),
  whatsapp: z
    .string()
    .transform((s) => s.replace(/\D/g, ""))
    .refine((s) => s === "" || (s.length >= 10 && s.length <= 15), bad()),
  pin: z.string().trim().regex(/^\d{4}$/, adminT("businesses.form.pinFormat")),
  active: z.boolean(),
});

function parse(form: FormData) {
  return Business.safeParse({
    ...Object.fromEntries(
      ["name", "slug", "cityId", "categoryId", "taglineEs", "taglineEn", "guideEs", "guideEn", "address", "mapsUrl", "instagram", "whatsapp", "pin"].map(
        (k) => [k, String(form.get(k) ?? "")],
      ),
    ),
    active: form.get("active") === "on",
  });
}

async function slugTaken(slug: string, exceptId?: string) {
  const [row] = await db
    .select({ id: schema.businesses.id })
    .from(schema.businesses)
    .where(and(eq(schema.businesses.slug, slug), exceptId ? ne(schema.businesses.id, exceptId) : undefined))
    .limit(1);
  return !!row;
}

/** Uploads new photos (already resized in the browser) and returns their URLs */
async function uploadPhotos(businessId: string, form: FormData) {
  const files = form.getAll("newPhotos").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length || !isStorageConfigured()) return [];
  return Promise.all(files.map((f) => uploadBusinessPhoto(businessId, f)));
}

/** Create (id = null) or update a business. Bound with .bind(null, id) */
export async function saveBusiness(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = parse(form);
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));
  const data = parsed.data;

  const slug = data.slug || slugify(data.name);
  if (await slugTaken(slug, id ?? undefined)) {
    return { ok: false, message: adminT("common.formErrors"), errors: { slug: adminT("businesses.form.slugTaken") } };
  }

  const values = { ...data, slug, updatedAt: new Date() };
  const businessId = id ?? crypto.randomUUID();
  const kept = form.getAll("keepPhoto").map(String);

  let uploaded: string[];
  try {
    uploaded = await uploadPhotos(businessId, form);
  } catch {
    return { ok: false, message: adminT("businesses.form.uploadFailed") };
  }

  if (id) {
    const before = await db.select({ photos: schema.businesses.photos }).from(schema.businesses).where(eq(schema.businesses.id, id));
    await db.update(schema.businesses).set({ ...values, photos: [...kept, ...uploaded] }).where(eq(schema.businesses.id, id));
    await removeBusinessPhotos((before[0]?.photos ?? []).filter((url) => !kept.includes(url))).catch(() => {});
  } else {
    await db.insert(schema.businesses).values({ ...values, id: businessId, photos: uploaded });
  }

  updateTag(CATALOG);
  revalidatePath("/admin/comercios", "layout");
  if (!id) redirect(`/admin/comercios/${businessId}`);

  const clash = data.active ? await exclusivityClash(data.categoryId, data.cityId, id) : null;
  return {
    ok: true,
    message: clash
      ? `${adminT("common.saved")} ${adminT("businesses.form.exclusivity", clash)}`
      : adminT("common.saved"),
  };
}

export async function deleteBusiness(id: string, _: ActionState): Promise<ActionState> {
  await requireAdmin();
  const [used] = await db
    .select({ n: count() })
    .from(schema.redemptions)
    .innerJoin(schema.offers, eq(schema.offers.id, schema.redemptions.offerId))
    .where(and(eq(schema.offers.businessId, id), isNull(schema.redemptions.undoneAt)));
  if (used.n > 0) return { ok: false, message: adminT("businesses.form.deleteBlocked") };

  // Only reverted redemptions and PIN attempts can remain: clear them so the cascade can run
  const gone = await db.transaction(async (tx) => {
    const offerIds = tx.select({ id: schema.offers.id }).from(schema.offers).where(eq(schema.offers.businessId, id));
    await tx.delete(schema.redemptions).where(inArray(schema.redemptions.offerId, offerIds));
    await tx.delete(schema.redeemAttempts).where(eq(schema.redeemAttempts.businessId, id));
    const [row] = await tx.delete(schema.businesses).where(eq(schema.businesses.id, id)).returning({ photos: schema.businesses.photos });
    return row;
  });
  await removeBusinessPhotos(gone?.photos ?? []).catch(() => {});

  updateTag(CATALOG);
  revalidatePath("/admin/comercios", "layout");
  redirect("/admin/comercios");
}
