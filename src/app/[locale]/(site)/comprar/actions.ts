"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { routing, type Locale } from "@/i18n/routing";
import { getPathname } from "@/i18n/navigation";
import { site } from "@/config/site";
import { getPublicSettings } from "@/lib/catalog";
import { recordAttempt, tooManyAttempts } from "@/lib/auth/rate-limit";
import { createPreference, isPaymentsEnabled } from "@/lib/mercadopago";
import { createOrder, setPreference } from "@/lib/orders";

export type BuyState = { ok?: boolean; message?: string; errors?: Record<string, string> };

/** Creates the order and sends the buyer to Mercado Pago's checkout */
export async function startCheckout(locale: Locale, _: BuyState, form: FormData): Promise<BuyState> {
  const lang = routing.locales.includes(locale) ? locale : "es";
  const t = await getTranslations({ locale: lang, namespace: "buy.errors" });
  if (!isPaymentsEnabled()) return { ok: false, message: t("generic") };

  const Buyer = z.object({
    name: z.string().trim().min(1, t("required")).max(80),
    whatsapp: z
      .string()
      .transform((s) => s.replace(/\D/g, ""))
      .refine((s) => s.length >= 10 && s.length <= 15, t("phone")),
    email: z.union([z.literal(""), z.string().trim().toLowerCase().email(t("email"))]),
    accept: z.literal("on", { error: t("accept") }),
  });
  const parsed = Buyer.safeParse({
    name: String(form.get("name") ?? ""),
    whatsapp: String(form.get("whatsapp") ?? ""),
    email: String(form.get("email") ?? ""),
    accept: form.get("accept") ?? "",
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, message: t("form"), errors };
  }

  // A few checkouts per connection per hour is plenty for real buyers
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooManyAttempts(`buy:${ip}`, 10, 60 * 60 * 1000)) return { ok: false, message: t("generic") };
  recordAttempt(`buy:${ip}`);

  const { name, whatsapp, email } = parsed.data;
  const { priceMxn } = await getPublicSettings();

  let checkoutUrl: string;
  try {
    const orderId = await createOrder({ name, whatsapp, email }, priceMxn);
    const tBuy = await getTranslations({ locale: lang, namespace: "buy" });
    const pref = await createPreference({
      orderId,
      title: tBuy("item"),
      amountMxn: priceMxn,
      payer: { name, email: email || undefined },
      backUrl: (estado) => `${site.url}${getPathname({ href: { pathname: "/compra/[estado]", params: { estado } }, locale: lang })}?order=${orderId}`,
    });
    await setPreference(orderId, pref.id);
    checkoutUrl = pref.checkoutUrl;
  } catch (error) {
    console.error("[checkout]", error);
    return { ok: false, message: t("generic") };
  }
  redirect(checkoutUrl);
}
