import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { site } from "@/config/site";

/*
 * Mercado Pago Checkout Pro through its REST API (no SDK needed).
 * Docs: https://www.mercadopago.com.mx/developers/es/reference
 *
 * MP_MOCK=1 swaps the real API for a local simulator so the whole flow can
 * be tested without credentials. It only works on a localhost site URL.
 */

const API = "https://api.mercadopago.com";

export const isMock = () => process.env.MP_MOCK === "1" && /^http:\/\/(localhost|127\.0\.0\.1)/.test(site.url);
export const isPaymentsEnabled = () => isMock() || !!process.env.MP_ACCESS_TOKEN;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(API + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Mercado Pago ${path} → ${res.status} ${await res.text()}`);
  return res.json() as Promise<T>;
}

export type Preference = { id: string; checkoutUrl: string };

/** Creates the checkout for one passport and returns where to send the buyer */
export async function createPreference(input: {
  orderId: string;
  title: string;
  amountMxn: number;
  payer: { name: string; email?: string };
  backUrl: (status: "ok" | "pending" | "failed") => string;
}): Promise<Preference> {
  if (isMock()) {
    const back = encodeURIComponent(input.backUrl("ok").replace(/\/ok(\?.*)?$/, ""));
    return { id: `mock-pref-${input.orderId}`, checkoutUrl: `${site.url}/api/mercadopago/mock?order=${input.orderId}&back=${back}` };
  }

  const pref = await api<{ id: string; init_point: string; sandbox_init_point: string }>("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items: [{ id: "pasaporte", title: input.title, quantity: 1, currency_id: "MXN", unit_price: input.amountMxn }],
      payer: { name: input.payer.name, ...(input.payer.email ? { email: input.payer.email } : {}) },
      external_reference: input.orderId,
      back_urls: { success: input.backUrl("ok"), pending: input.backUrl("pending"), failure: input.backUrl("failed") },
      auto_return: "approved",
      notification_url: `${site.url}/api/mercadopago/webhook`,
      statement_descriptor: "PMVIVE",
    }),
  });
  // Test credentials ("TEST-…") must use the sandbox checkout
  const sandbox = process.env.MP_ACCESS_TOKEN?.startsWith("TEST-");
  return { id: pref.id, checkoutUrl: sandbox ? pref.sandbox_init_point : pref.init_point };
}

export type Payment = {
  id: string;
  status: "approved" | "pending" | "in_process" | "authorized" | "rejected" | "cancelled" | "refunded" | "charged_back";
  amount: number;
  currency: string;
  orderId: string;
};

/** Reads a payment from Mercado Pago (the source of truth, never the URL) */
export async function getPayment(id: string): Promise<Payment | null> {
  if (isMock()) {
    // mock-<orderId>-<status>, created by the local simulator
    const m = /^mock-([0-9a-f-]{36})-(approved|pending|rejected)$/.exec(id);
    if (!m) return null;
    const { db, schema } = await import("@/db");
    const { eq } = await import("drizzle-orm");
    const [order] = await db.select({ amount: schema.orders.amountMxn }).from(schema.orders).where(eq(schema.orders.id, m[1]));
    return order ? { id, status: m[2] as Payment["status"], amount: order.amount, currency: "MXN", orderId: m[1] } : null;
  }
  if (!/^\d+$/.test(id)) return null;
  const p = await api<{ id: number; status: Payment["status"]; transaction_amount: number; currency_id: string; external_reference: string }>(
    `/v1/payments/${id}`,
  );
  return { id: String(p.id), status: p.status, amount: p.transaction_amount, currency: p.currency_id, orderId: p.external_reference };
}

/**
 * Validates the x-signature header of a webhook notification.
 * Manifest: "id:{data.id};request-id:{x-request-id};ts:{ts};" signed with
 * HMAC-SHA256 using the secret from the Mercado Pago dashboard.
 */
export function verifyWebhook(headers: Headers, dataId: string): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return false;
  const signature = headers.get("x-signature") ?? "";
  const requestId = headers.get("x-request-id") ?? "";
  const parts = Object.fromEntries(signature.split(",").map((kv) => kv.trim().split("=") as [string, string]));
  if (!parts.ts || !parts.v1) return false;

  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
