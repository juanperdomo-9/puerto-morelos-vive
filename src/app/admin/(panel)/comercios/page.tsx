import Link from "next/link";
import { adminT, adminTKey } from "@/lib/admin/i18n";
import { listBusinesses, listCategories, listCities } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/session";
import { ButtonLink, PageHeader, StatusPill } from "@/components/admin/ui";

const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/i.test(v);

export default async function BusinessesPage({ searchParams }: PageProps<"/admin/comercios">) {
  await requireAdmin();
  const sp = await searchParams;
  const filter = { cityId: isUuid(sp.ciudad) ? sp.ciudad : undefined, categoryId: isUuid(sp.rubro) ? sp.rubro : undefined };
  const [rows, cities, categories] = await Promise.all([listBusinesses(filter), listCities(), listCategories()]);
  const t = (k: string) => adminTKey(`businesses.${k}`);

  return (
    <>
      <PageHeader title={t("title")} action={<ButtonLink href="/admin/comercios/nuevo">{t("new")}</ButtonLink>} />

      {/* Plain GET form: filters live in the URL */}
      <form className="mb-6 flex flex-wrap items-center gap-3">
        <select name="ciudad" defaultValue={filter.cityId ?? ""} aria-label={t("columns.city")} className="h-10 rounded-md border border-ink/25 bg-card px-3 text-sm">
          <option value="">{t("allCities")}</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>{c.nameEs}</option>
          ))}
        </select>
        <select name="rubro" defaultValue={filter.categoryId ?? ""} aria-label={t("columns.category")} className="h-10 rounded-md border border-ink/25 bg-card px-3 text-sm">
          <option value="">{t("allCategories")}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.nameEs}</option>
          ))}
        </select>
        <button className="h-10 rounded-md border border-ink/25 px-4 text-sm font-semibold hover:border-ink">{t("filter")}</button>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-ink/25 p-8 text-center text-muted">{t("empty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-ink/12 bg-card">
          <table className="w-full min-w-[640px] text-left text-[15px]">
            <thead className="border-b border-ink/12 text-[13px] text-muted">
              <tr>
                {(["name", "city", "category", "offers", "used", "status"] as const).map((k) => (
                  <th key={k} scope="col" className="px-4 py-3 font-medium">{t(`columns.${k}`)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id} className="border-b border-ink/8 last:border-0 hover:bg-paper/60">
                  <td className="px-4 py-3">
                    <Link href={`/admin/comercios/${b.id}`} className="font-semibold underline-offset-4 hover:underline">{b.name}</Link>
                  </td>
                  <td className="px-4 py-3">{b.city}</td>
                  <td className="px-4 py-3">{b.category}</td>
                  <td className="px-4 py-3 tabular-nums">{b.offers}</td>
                  <td className="px-4 py-3 tabular-nums">{b.used}</td>
                  <td className="px-4 py-3">
                    <StatusPill active={b.active} labels={[adminT("common.active"), adminT("common.inactive")]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
