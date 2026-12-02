import { desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminTKey } from "@/lib/admin/i18n";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ActionForm, Field, SubmitButton } from "@/components/admin/form";
import { createBatch } from "./actions";

const { cardBatches, cards } = schema;
const day = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "America/Cancun" });

export default async function BatchesPage() {
  await requireAdmin();
  const rows = await db
    .select({
      id: cardBatches.id,
      label: cardBatches.label,
      quantity: cardBatches.quantity,
      notes: cardBatches.notes,
      createdAt: cardBatches.createdAt,
      activated: sql<number>`(select count(*)::int from ${cards} where ${cards.batchId} = ${cardBatches.id} and ${cards.status} = 'active')`,
    })
    .from(cardBatches)
    .orderBy(desc(cardBatches.createdAt));
  const t = (k: string) => adminTKey(`batches.${k}`);

  return (
    <>
      <PageHeader title={t("title")} />
      <p className="-mt-4 max-w-2xl text-muted">{t("intro")}</p>
      <p className="mt-2 mb-8 max-w-2xl text-sm text-muted">{t("printHint")}</p>

      <div className="grid gap-8 xl:grid-cols-[1fr_380px] xl:items-start">
        {rows.length === 0 ? (
          <p className="rounded-xl border border-dashed border-ink/25 p-8 text-center text-muted">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-ink/12 bg-card">
            <table className="w-full min-w-[620px] text-left text-[15px]">
              <thead className="border-b border-ink/12 text-[13px] text-muted">
                <tr>
                  {(["label", "quantity", "activated", "created", "files"] as const).map((k) => (
                    <th key={k} scope="col" className="px-4 py-3 font-medium">{t(`columns.${k}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr key={b.id} className="border-b border-ink/8 last:border-0">
                    <td className="px-4 py-3">
                      <span className="font-semibold">{b.label}</span>
                      {b.notes && <span className="block text-[13px] text-muted">{b.notes}</span>}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{b.quantity}</td>
                    <td className="px-4 py-3 tabular-nums">{b.activated}</td>
                    <td className="px-4 py-3 text-muted">{day.format(b.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-3 text-sm font-semibold">
                        <a href={`/admin/lotes/${b.id}/pdf`} className="underline underline-offset-4">{t("pdf")}</a>
                        <a href={`/admin/lotes/${b.id}/csv`} className="underline underline-offset-4">{t("csv")}</a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Panel title={t("new")}>
          <ActionForm action={createBatch} className="grid gap-4">
            <Field name="label" label={t("label")} placeholder={t("labelPlaceholder")} required />
            <Field name="quantity" type="number" min={1} max={500} inputMode="numeric" label={t("quantity")} hint={t("quantityHint")} defaultValue={50} required />
            <Field as="textarea" name="notes" label={t("notes")} rows={2} optional />
            <div>
              <SubmitButton>{t("create")}</SubmitButton>
            </div>
          </ActionForm>
        </Panel>
      </div>

      <section className="mt-10 flex max-w-2xl flex-col gap-2 rounded-xl border border-ink/12 bg-card p-6">
        <a href="/admin/lotes/flyer" download className="font-semibold underline underline-offset-4">{t("flyer")}</a>
        <p className="text-sm text-muted">{t("flyerHint")}</p>
      </section>
    </>
  );
}
