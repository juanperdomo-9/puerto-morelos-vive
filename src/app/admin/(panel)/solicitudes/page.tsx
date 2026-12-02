import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { adminT, adminTKey } from "@/lib/admin/i18n";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { setApplicationStatus } from "./actions";

const STATUSES = schema.applicationStatus.enumValues;
const TONE: Record<(typeof STATUSES)[number], string> = {
  new: "bg-sun/40 text-ink",
  contacted: "bg-reef/15 text-reef-deep",
  approved: "bg-ink text-paper",
  discarded: "bg-ink/8 text-muted",
};
const day = new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Cancun" });

export default async function ApplicationsPage() {
  await requireAdmin();
  const rows = await db
    .select({ app: schema.applications, city: schema.cities.nameEs })
    .from(schema.applications)
    .leftJoin(schema.cities, eq(schema.cities.id, schema.applications.cityId))
    .orderBy(desc(schema.applications.createdAt));
  const t = (k: string) => adminTKey(`applications.${k}`);

  return (
    <>
      <PageHeader title={t("title")} />
      <p className="-mt-4 mb-8 text-muted">{t("intro")}</p>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink/25 p-8 text-center text-muted">{t("empty")}</p>
      ) : (
        <ul className="grid gap-4">
          {rows.map(({ app, city }) => (
            <li key={app.id} className="grid gap-4 rounded-xl border border-ink/12 bg-card p-5 lg:grid-cols-[1fr_auto]">
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-semibold">{app.businessName}</h2>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE[app.status]}`}>{t(`status.${app.status}`)}</span>
                </div>
                <p className="text-sm text-muted">
                  {adminT("applications.received", { date: day.format(app.createdAt) })} · {app.contactName}
                  {app.email && ` · ${app.email}`}
                </p>
                <dl className="mt-1 grid gap-x-6 gap-y-1 text-[15px] sm:grid-cols-[auto_1fr]">
                  <dt className="text-muted">{t("category")}</dt>
                  <dd>{app.categoryText}</dd>
                  <dt className="text-muted">{t("city")}</dt>
                  <dd>{city ?? adminT("common.none")}</dd>
                  {app.proposedOffer && (
                    <>
                      <dt className="text-muted">{t("offer")}</dt>
                      <dd>{app.proposedOffer}</dd>
                    </>
                  )}
                  {app.message && (
                    <>
                      <dt className="text-muted">{t("message")}</dt>
                      <dd className="whitespace-pre-line">{app.message}</dd>
                    </>
                  )}
                </dl>
              </div>

              <div className="flex flex-wrap items-start gap-3 lg:flex-col lg:items-end">
                <a href={`https://wa.me/${app.whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center rounded-md bg-ink px-4 text-sm font-semibold text-paper hover:bg-ink-soft">
                  {t("writeWhatsapp")} ↗
                </a>
                <form action={setApplicationStatus.bind(null, app.id)} className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`st-${app.id}`}>{t("statusLabel")}</label>
                  <select id={`st-${app.id}`} name="status" defaultValue={app.status} className="h-10 rounded-md border border-ink/25 bg-card px-3 text-sm">
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{t(`status.${s}`)}</option>
                    ))}
                  </select>
                  <button className="h-10 rounded-md border border-ink/25 px-3 text-sm font-semibold hover:border-ink">{t("update")}</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
