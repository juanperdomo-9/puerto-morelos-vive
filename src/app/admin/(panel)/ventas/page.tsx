import Link from "next/link";
import { desc, eq, sum } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminT, adminTKey } from "@/lib/admin/i18n";
import { requireAdmin } from "@/lib/auth/session";
import { isMock, isPaymentsEnabled } from "@/lib/mercadopago";
import { PageHeader } from "@/components/admin/ui";

const { orders, holders, cards } = schema;
const when = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Cancun" });
const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

const TONE = {
  pending: "bg-sun/40 text-ink",
  approved: "bg-reef/15 text-reef-deep",
  rejected: "bg-coral/15 text-coral-deep",
  cancelled: "bg-ink/8 text-muted",
} as const;

export default async function SalesPage() {
  await requireAdmin();
  const [rows, [total]] = await Promise.all([
    db
      .select({
        id: orders.id,
        createdAt: orders.createdAt,
        amount: orders.amountMxn,
        status: orders.status,
        paymentId: orders.mpPaymentId,
        cardId: orders.cardId,
        code: cards.code,
        name: holders.name,
        whatsapp: holders.whatsapp,
        email: holders.email,
      })
      .from(orders)
      .innerJoin(holders, eq(holders.id, orders.holderId))
      .leftJoin(cards, eq(cards.id, orders.cardId))
      .orderBy(desc(orders.createdAt))
      .limit(200),
    db.select({ total: sum(orders.amountMxn) }).from(orders).where(eq(orders.status, "approved")),
  ]);
  const t = (k: string) => adminTKey(`sales.${k}`);

  return (
    <>
      <PageHeader title={t("title")} />
      <p className="-mt-4 mb-4 text-muted">{t("intro")}</p>
      {!isPaymentsEnabled() && <p className="mb-6 rounded-md bg-sun/30 px-4 py-3 text-sm font-medium">{t("disabled")}</p>}
      {isMock() && <p className="mb-6 rounded-md bg-reef/15 px-4 py-3 text-sm font-medium text-reef-deep">{t("mock")}</p>}
      <p className="mb-6 font-semibold">{adminT("sales.total", { amount: mxn.format(Number(total?.total ?? 0)) })}</p>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink/25 p-8 text-center text-muted">{t("empty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-ink/12 bg-card">
          <table className="w-full min-w-[760px] text-left text-[15px]">
            <thead className="border-b border-ink/12 text-[13px] text-muted">
              <tr>
                {(["date", "buyer", "amount", "status", "card", "payment"] as const).map((k) => (
                  <th key={k} scope="col" className="px-4 py-3 font-medium">{t(`columns.${k}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id} className="border-b border-ink/8 last:border-0">
                  <td className="px-4 py-3 text-muted">{when.format(o.createdAt)}</td>
                  <td className="px-4 py-3">
                    <span className="font-semibold">{o.name}</span>
                    {o.whatsapp && <span className="block text-[13px] text-muted">+{o.whatsapp}</span>}
                    {o.email && <span className="block text-[13px] text-muted">{o.email}</span>}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{mxn.format(o.amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[o.status]}`}>{t(`status.${o.status}`)}</span>
                  </td>
                  <td className="px-4 py-3">
                    {o.cardId ? (
                      <Link href={`/admin/tarjetas/${o.cardId}`} className="font-semibold tracking-wide underline-offset-4 hover:underline">{o.code}</Link>
                    ) : (
                      <span className="text-muted">{t("noCard")}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-[13px] text-muted">{o.paymentId ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
