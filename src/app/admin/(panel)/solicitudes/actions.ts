"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";

const STATUSES = schema.applicationStatus.enumValues;

export async function setApplicationStatus(id: string, form: FormData) {
  await requireAdmin();
  const status = String(form.get("status"));
  if (!STATUSES.includes(status as (typeof STATUSES)[number])) return;
  await db
    .update(schema.applications)
    .set({ status: status as (typeof STATUSES)[number] })
    .where(eq(schema.applications.id, id));
  revalidatePath("/admin/solicitudes");
}
