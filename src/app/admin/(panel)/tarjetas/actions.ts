"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { createCards } from "@/lib/cards";
import { fieldErrors, type ActionState } from "@/lib/admin/action-state";
import { adminT } from "@/lib/admin/i18n";

const Holder = z.object({
  name: z.string().trim().min(1, adminT("common.required")).max(80),
  whatsapp: z
    .string()
    .transform((s) => s.replace(/\D/g, ""))
    .refine((s) => s === "" || (s.length >= 10 && s.length <= 15), adminT("common.invalid")),
  email: z.union([z.literal(""), z.string().trim().toLowerCase().email(adminT("common.invalid"))]),
});

/** Hand sale or courtesy: an active online card for this person */
export async function createManualCard(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = Holder.safeParse({
    name: String(form.get("name") ?? ""),
    whatsapp: String(form.get("whatsapp") ?? ""),
    email: String(form.get("email") ?? ""),
  });
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));

  const [holder] = await db.insert(schema.holders).values(parsed.data).returning({ id: schema.holders.id });
  const [card] = await createCards({ quantity: 1, source: "online", status: "active", holderId: holder.id });
  const [row] = await db.select({ id: schema.cards.id }).from(schema.cards).where(eq(schema.cards.code, card.code));
  redirect(`/admin/tarjetas/${row.id}`);
}

/** Reverts a stamp made by mistake: the perk is available again */
export async function undoRedemption(cardId: string, redemptionId: string) {
  const admin = await requireAdmin();
  await db
    .update(schema.redemptions)
    .set({ undoneAt: new Date(), undoneBy: admin.id })
    .where(and(eq(schema.redemptions.id, redemptionId), eq(schema.redemptions.cardId, cardId), isNull(schema.redemptions.undoneAt)));
  revalidatePath(`/admin/tarjetas/${cardId}`);
}

/** Cancels a card (stops working at partner places) or brings it back */
export async function toggleCardVoid(cardId: string) {
  await requireAdmin();
  const [card] = await db.select().from(schema.cards).where(eq(schema.cards.id, cardId));
  if (!card) return;
  const status = card.status === "void" ? (card.holderId ? "active" : "unassigned") : "void";
  await db.update(schema.cards).set({ status }).where(eq(schema.cards.id, cardId));
  revalidatePath(`/admin/tarjetas/${cardId}`);
}
