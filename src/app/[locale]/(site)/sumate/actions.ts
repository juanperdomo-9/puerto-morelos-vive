"use server";

import { headers } from "next/headers";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { routing, type Locale } from "@/i18n/routing";
import { recordAttempt, tooManyAttempts } from "@/lib/auth/rate-limit";

export type JoinState = { ok?: boolean; message?: string; errors?: Record<string, string> };

/** Public "list my business" form. Locale is bound by the page. */
export async function applyToJoin(locale: Locale, _: JoinState, form: FormData): Promise<JoinState> {
  const t = await getTranslations({ locale: routing.locales.includes(locale) ? locale : "es", namespace: "join.errors" });

  // Honeypot: real people never see or fill this field
  if (String(form.get("website") ?? "")) return { ok: true };

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `join:${ip}`;
  if (tooManyAttempts(key, 5, 60 * 60 * 1000)) return { ok: false, message: t("rate") };

  const Join = z.object({
    businessName: z.string().trim().min(1, t("required")).max(120),
    categoryText: z.string().trim().min(1, t("required")).max(80),
    cityId: z.union([z.literal(""), z.uuid()]),
    contactName: z.string().trim().min(1, t("required")).max(80),
    whatsapp: z
      .string()
      .transform((s) => s.replace(/\D/g, ""))
      .refine((s) => s.length >= 10 && s.length <= 15, t("phone")),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email(t("email"))]),
    proposedOffer: z.string().trim().max(200),
    message: z.string().trim().max(1000),
  });

  const fields = ["businessName", "categoryText", "cityId", "contactName", "whatsapp", "email", "proposedOffer", "message"];
  const parsed = Join.safeParse(Object.fromEntries(fields.map((k) => [k, String(form.get(k) ?? "")])));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: t("form"), errors };
  }

  try {
    const { cityId, ...rest } = parsed.data;
    await db.insert(schema.applications).values({ ...rest, cityId: cityId || null });
    recordAttempt(key);
    return { ok: true };
  } catch {
    return { ok: false, message: t("generic") };
  }
}
