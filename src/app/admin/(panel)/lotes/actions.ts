"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { createCards } from "@/lib/cards";
import { fieldErrors, type ActionState } from "@/lib/admin/action-state";
import { adminT } from "@/lib/admin/i18n";

const Batch = z.object({
  label: z.string().trim().min(1, adminT("common.required")).max(80),
  quantity: z.coerce.number({ error: adminT("common.invalid") }).int().min(1, adminT("common.invalid")).max(500, adminT("common.invalid")),
  notes: z.string().trim().max(500),
});

/** Generates a batch of unregistered physical cards (one QR each) */
export async function createBatch(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = Batch.safeParse({
    label: String(form.get("label") ?? ""),
    quantity: String(form.get("quantity") ?? ""),
    notes: String(form.get("notes") ?? ""),
  });
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));

  const [batch] = await db
    .insert(schema.cardBatches)
    .values({ ...parsed.data, createdBy: admin.id })
    .returning({ id: schema.cardBatches.id });
  await createCards({ quantity: parsed.data.quantity, source: "physical", status: "unassigned", batchId: batch.id });

  revalidatePath("/admin/lotes");
  return { ok: true, message: adminT("batches.created", { count: parsed.data.quantity }) };
}
