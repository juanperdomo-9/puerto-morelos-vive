import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminT, adminTKey } from "@/lib/admin/i18n";
import { requireAdmin } from "@/lib/auth/session";
import { getPathname } from "@/i18n/navigation";
import { site } from "@/config/site";
import { PageHeader, Panel } from "@/components/admin/ui";
import { CopyLink } from "@/components/admin/CopyLink";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { toggleCardVoid, undoRedemption } from "../actions";

const { cards, holders, cardBatches, redemptions, offers, businesses } = schema;
const when = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Cancun" });

export default async function CardDetailPage({ params }: PageProps<"/admin/tarjetas/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const [row] = await db
    .select({ card: cards, holder: holders, batch: cardBatches.label })
    .from(cards)
    .leftJoin(holders, eq(holders.id, cards.holderId))
    .leftJoin(cardBatches, eq(cardBatches.id, cards.batchId))
    .where(eq(cards.id, id))
    .limit(1);
  if (!row) notFound();
  const { card, holder } = row;

  const stamps = await db
    .select({ id: redemptions.id, at: redemptions.redeemedAt, undoneAt: redemptions.undoneAt, perk: offers.titleEs, place: businesses.name })
    .from(redemptions)
    .innerJoin(offers, eq(offers.id, redemptions.offerId))
    .innerJoin(businesses, eq(businesses.id, offers.businessId))
    .where(eq(redemptions.cardId, id))
    .orderBy(desc(redemptions.redeemedAt));

  const t = (k: string) => adminTKey(`cards.${k}`);
  const url = site.url + getPathname({ href: { pathname: "/tarjeta/[token]", params: { token: card.token } }, locale: "es" });
  const message = adminT("cards.sendMessage", { name: holder?.name.split(" ")[0] ?? "", url });

  return (
    <>
      <PageHeader title={card.code} back={{ href: "/admin/tarjetas", label: t("title") }} />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px] xl:items-start">
        <div className="grid gap-6">
          <Panel title={t("link")}>
            <CopyLink url={url} />
            <div className="mt-4 flex flex-wrap gap-3">
              <a href={url} target="_blank" rel="noopener" className="inline-flex h-11 items-center rounded-md border border-ink/25 px-4 text-sm font-semibold hover:border-ink">
                {t("open")} ↗
              </a>
              {holder?.whatsapp ? (
                <a
                  href={`https://wa.me/${holder.whatsapp}?text=${encodeURIComponent(message)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center rounded-md bg-[#25d366] px-4 text-sm font-semibold text-[#08311a]"
                >
                  {t("sendWhatsapp")}
                </a>
              ) : (
                <p className="self-center text-sm text-muted">{t("noWhatsapp")}</p>
              )}
            </div>
          </Panel>

          <Panel title={t("redemptions")}>
            {stamps.length === 0 ? (
              <p className="text-muted">{t("noRedemptions")}</p>
            ) : (
              <ul className="grid gap-2">
                {stamps.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-ink/12 px-4 py-3">
                    <div className={s.undoneAt ? "text-muted line-through" : ""}>
                      <p className="font-semibold">{s.perk}</p>
                      <p className="text-sm text-muted">
                        {s.place} · {when.format(s.at)}
                      </p>
                    </div>
                    {s.undoneAt ? (
                      <span className="text-sm text-muted">{t("undone")}</span>
                    ) : (
                      <ConfirmButton action={undoRedemption.bind(null, card.id, s.id)} confirm={t("undoConfirm")} label={t("undo")} />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid gap-6">
          <Panel>
            <dl className="grid gap-3 text-[15px]">
              <div>
                <dt className="text-[13px] text-muted">{t("columns.status")}</dt>
                <dd className="font-semibold">{t(`status.${card.status}`)}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">{t("columns.source")}</dt>
                <dd>
                  {t(`source.${card.source}`)}
                  {row.batch && <span className="text-muted"> · {adminT("cards.batch", { label: row.batch })}</span>}
                </dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">{t("columns.holder")}</dt>
                <dd>
                  {holder ? (
                    <>
                      <span className="font-semibold">{holder.name}</span>
                      {holder.whatsapp && <span className="block text-sm">+{holder.whatsapp}</span>}
                      {holder.email && <span className="block text-sm">{holder.email}</span>}
                    </>
                  ) : (
                    <span className="text-muted">{t("notActivated")}</span>
                  )}
                </dd>
              </div>
              {card.activatedAt && <p className="text-sm text-muted">{adminT("cards.activatedAt", { date: when.format(card.activatedAt) })}</p>}
            </dl>
          </Panel>
          <Panel>
            <p className="mb-3 text-sm text-muted">{t("voidHint")}</p>
            <ConfirmButton
              action={toggleCardVoid.bind(null, card.id)}
              confirm={adminT("common.confirmDelete")}
              label={card.status === "void" ? t("reactivate") : t("void")}
              danger={card.status !== "void"}
            />
          </Panel>
        </div>
      </div>
    </>
  );
}
