"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { routing, type Locale } from "@/i18n/routing";
import { activateCard, checkAndRedeem, type RedeemResult } from "@/lib/cards";
import { getPathname } from "@/i18n/navigation";

/** Step 1 at the counter: is this the restaurant's PIN? (nothing stamped yet) */
export async function verifyPin(token: string, offerId: string, pin: string): Promise<RedeemResult> {
  return checkAndRedeem(token, offerId, pin, false);
}

/** Step 2: the hold finished — stamp the coupon for real */
export async function redeemOffer(locale: Locale, token: string, offerId: string, pin: string): Promise<RedeemResult> {
  const result = await checkAndRedeem(token, offerId, pin, true);
  if (result.ok) revalidatePath(getPathname({ href: { pathname: "/tarjeta/[token]", params: { token } }, locale }));
  return result;
}

export type ActivateState = { ok?: boolean; message?: string; errors?: Record<string, string> };

export async function activate(locale: Locale, token: string, _: ActivateState, form: FormData): Promise<ActivateState> {
  const t = await getTranslations({ locale: routing.locales.includes(locale) ? locale : "es", namespace: "card.activate" });
  const Holder = z.object({
    name: z.string().trim().min(1, t("required")).max(80),
    whatsapp: z
      .string()
      .transform((s) => s.replace(/\D/g, ""))
      .refine((s) => s.length >= 10 && s.length <= 15, t("phone")),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email(t("emailInvalid"))]),
  });
  const parsed = Holder.safeParse({
    name: String(form.get("name") ?? ""),
    whatsapp: String(form.get("whatsapp") ?? ""),
    email: String(form.get("email") ?? ""),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, errors };
  }

  const ok = await activateCard(token, parsed.data);
  if (!ok) return { ok: false, message: t("taken") };
  revalidatePath(getPathname({ href: { pathname: "/tarjeta/[token]", params: { token } }, locale }));
  return { ok: true };
}
