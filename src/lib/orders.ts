import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { newCode, newToken } from "@/lib/cards";
import type { Payment } from "@/lib/mercadopago";

const { orders, holders, cards } = schema;

/** A pending order for one passport (price always taken from Ajustes) */
export async function createOrder(holder: { name: string; whatsapp: string; email: string }, amountMxn: number) {
  return db.transaction(async (tx) => {
    const [h] = await tx.insert(holders).values(holder).returning({ id: holders.id });
    const [o] = await tx.insert(orders).values({ holderId: h.id, amountMxn }).returning({ id: orders.id });
    return o.id;
  });
}

export async function setPreference(orderId: string, preferenceId: string) {
  await db.update(orders).set({ mpPreferenceId: preferenceId }).where(eq(orders.id, orderId));
}

/**
 * Applies a payment to its order. Called by the webhook and, as a fallback,
 * by the return page. Idempotent: the order row is locked, and an approved
 * order is never processed twice, so exactly one card is created per sale.
 */
export async function applyPayment(payment: Payment) {
  if (!/^[0-9a-f-]{36}$/i.test(payment.orderId)) return;

  await db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, payment.orderId)).for("update").limit(1);
    if (!order || order.status === "approved") return;

    if (payment.status === "approved") {
      // Never trust an amount we didn't ask for
      if (payment.currency !== "MXN" || Math.round(payment.amount) !== order.amountMxn) {
        console.error(`[orders] amount mismatch for ${order.id}: ${payment.amount} ${payment.currency}`);
        return;
      }
      const [card] = await tx
        .insert(cards)
        .values({ code: newCode(), token: newToken(), source: "online", status: "active", holderId: order.holderId, activatedAt: new Date() })
        .returning({ id: cards.id });
      await tx
        .update(orders)
        .set({ status: "approved", paidAt: new Date(), mpPaymentId: payment.id, cardId: card.id })
        .where(eq(orders.id, order.id));
      return;
    }

    const status = payment.status === "rejected" ? "rejected" : payment.status === "cancelled" ? "cancelled" : "pending";
    await tx.update(orders).set({ status, mpPaymentId: payment.id }).where(eq(orders.id, order.id));
  });
}

/** What the return page needs to show after checkout */
export async function getOrderResult(orderId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const [row] = await db
    .select({ status: orders.status, token: cards.token, code: cards.code, name: holders.name, whatsapp: holders.whatsapp })
    .from(orders)
    .innerJoin(holders, eq(holders.id, orders.holderId))
    .leftJoin(cards, eq(cards.id, orders.cardId))
    .where(eq(orders.id, orderId))
    .limit(1);
  return row ?? null;
}
