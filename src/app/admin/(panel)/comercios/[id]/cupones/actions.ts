"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { and, count, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { fieldErrors, type ActionState } from "@/lib/admin/action-state";
import { adminT } from "@/lib/admin/i18n";

const req = () => adminT("common.required");
const bad = () => adminT("common.invalid");

const Offer = z.object({
  titleEs: z.string().trim().min(1, req()).max(120, bad()),
  titleEn: z.string().trim().min(1, req()).max(120, bad()),
  termsEs: z.string().trim().max(400, bad()),
  termsEn: z.string().trim().max(400, bad()),
  valueUsd: z.coerce.number({ error: bad() }).int(bad()).min(0, bad()).max(10000, bad()),
  validUntil: z.union([z.literal(""), z.iso.date(bad())]).transform((d) => d || null),
  active: z.boolean(),
});

const back = (businessId: string) => `/admin/comercios/${businessId}`;

/** Create (offerId = null) or update a coupon of a business */
export async function saveOffer(businessId: string, offerId: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = Offer.safeParse({
    ...Object.fromEntries(["titleEs", "titleEn", "termsEs", "termsEn", "valueUsd", "validUntil"].map((k) => [k, String(form.get(k) ?? "")])),
    active: form.get("active") === "on",
  });
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));

  if (offerId) {
    await db
      .update(schema.offers)
      .set(parsed.data)
      .where(and(eq(schema.offers.id, offerId), eq(schema.offers.businessId, businessId)));
  } else {
    await db.insert(schema.offers).values({ ...parsed.data, businessId });
  }

  updateTag("catalog");
  revalidatePath(back(businessId));
  redirect(back(businessId));
}

export async function deleteOffer(businessId: string, offerId: string, _: ActionState): Promise<ActionState> {
  await requireAdmin();
  const [used] = await db
    .select({ n: count() })
    .from(schema.redemptions)
    .where(and(eq(schema.redemptions.offerId, offerId), isNull(schema.redemptions.undoneAt)));
  if (used.n > 0) return { ok: false, message: adminT("offers.deleteBlocked") };

  await db.transaction(async (tx) => {
    // Reverted redemptions are history of a coupon that no longer exists
    await tx.delete(schema.redemptions).where(eq(schema.redemptions.offerId, offerId));
    await tx.delete(schema.offers).where(and(eq(schema.offers.id, offerId), eq(schema.offers.businessId, businessId)));
  });

  updateTag("catalog");
  revalidatePath(back(businessId));
  redirect(back(businessId));
}
