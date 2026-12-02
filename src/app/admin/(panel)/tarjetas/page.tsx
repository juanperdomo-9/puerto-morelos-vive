import Link from "next/link";
import { desc, eq, ilike, or, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminT, adminTKey } from "@/lib/admin/i18n";
import { requireAdmin } from "@/lib/auth/session";
import { ButtonLink, PageHeader } from "@/components/admin/ui";

const { cards, holders, cardBatches, redemptions } = schema;
const day = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "America/Cancun" });

export default async function CardsPage({ searchParams }: PageProps<"/admin/tarjetas">) {
  await requireAdmin();
  const q = String((await searchParams).q ?? "").trim().slice(0, 60);
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const digits = q.replace(/\D/g, "");

  const rows = await db
    .select({
      id: cards.id,
      code: cards.code,
      status: cards.status,
      source: cards.source,
      createdAt: cards.createdAt,
      holder: holders.name,
      batch: cardBatches.label,
      used: sql<number>`(select count(*)::int from ${redemptions} where ${redemptions.cardId} = ${cards.id} and ${redemptions.undoneAt} is null)`,
    })
    .from(cards)
    .leftJoin(holders, eq(holders.id, cards.holderId))
    .leftJoin(cardBatches, eq(cardBatches.id, cards.batchId))
    .where(
      q
        ? or(ilike(cards.code, like), ilike(holders.name, like), digits.length >= 4 ? ilike(holders.whatsapp, `%${digits}%`) : undefined)
        : undefined,
    )
    .orderBy(desc(cards.createdAt))
    .limit(100);

  const t = (k: string) => adminTKey(`cards.${k}`);

  return (
    <>
      <PageHeader title={t("title")} action={<ButtonLink href="/admin/tarjetas/nueva">{t("new")}</ButtonLink>} />

      <form className="mb-6 flex flex-wrap gap-3">
        <input
          name="q"
          defaultValue={q}
          placeholder={t("search")}
          aria-label={t("search")}
          className="h-11 min-w-0 flex-1 rounded-md border border-ink/25 bg-card px-3 text-[15px] sm:max-w-md"
        />
        <button className="h-11 rounded-md border border-ink/25 px-4 text-sm font-semibold hover:border-ink">{t("searchButton")}</button>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink/25 p-8 text-center text-muted">{t("empty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-ink/12 bg-card">
          <table className="w-full min-w-[720px] text-left text-[15px]">
            <thead className="border-b border-ink/12 text-[13px] text-muted">
              <tr>
                {(["code", "holder", "status", "source", "used", "created"] as const).map((k) => (
                  <th key={k} scope="col" className="px-4 py-3 font-medium">{t(`columns.${k}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="border-b border-ink/8 last:border-0 hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/tarjetas/${c.id}`} className="font-semibold tracking-wide underline-offset-4 hover:underline">{c.code}</Link>
                  </td>
                  <td className="px-4 py-3">{c.holder ?? <span className="text-muted">{adminT("common.none")}</span>}</td>
                  <td className="px-4 py-3">{t(`status.${c.status}`)}</td>
                  <td className="px-4 py-3">
                    {t(`source.${c.source}`)}
                    {c.batch && <span className="block text-[13px] text-muted">{adminT("cards.batch", { label: c.batch })}</span>}
                  </td>
                  <td className="px-4 py-3 tabular-nums">{c.used}</td>
                  <td className="px-4 py-3 text-muted">{day.format(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
