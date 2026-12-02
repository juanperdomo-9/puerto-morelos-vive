import { applyPayment } from "@/lib/orders";
import { getPayment, isMock, verifyWebhook } from "@/lib/mercadopago";

/**
 * Mercado Pago payment notifications. The body is only a hint ("payment
 * 123 changed"): we verify the signature, then read the payment from the
 * API and apply it. Any 5xx makes Mercado Pago retry later.
 */
export async function POST(request: Request) {
  const url = new URL(request.url);
  let body: { type?: string; data?: { id?: string | number } } = {};
  try {
    body = await request.json();
  } catch {}

  const type = url.searchParams.get("type") ?? body.type;
  const dataId = String(url.searchParams.get("data.id") ?? body.data?.id ?? "");
  if (type !== "payment" || !dataId) return new Response("ignored", { status: 200 });

  if (!isMock() && !verifyWebhook(request.headers, dataId)) {
    return new Response("invalid signature", { status: 401 });
  }

  try {
    const payment = await getPayment(dataId);
    if (payment) await applyPayment(payment);
    return new Response("ok", { status: 200 });
  } catch (error) {
    console.error("[mercadopago webhook]", error);
    return new Response("error", { status: 500 });
  }
}
