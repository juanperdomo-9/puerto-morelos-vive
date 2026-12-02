import Link from "next/link";
import { notFound } from "next/navigation";
import { adminT } from "@/lib/admin/i18n";
import { exclusivityClash, getBusiness, listCategories, listCities, listOffers } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/session";
import { isStorageConfigured } from "@/lib/storage";
import { ButtonLink, PageHeader, Panel, StatusPill } from "@/components/admin/ui";
import { BusinessForm } from "@/components/admin/BusinessForm";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { deleteBusiness, saveBusiness } from "../actions";

const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);
const day = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function EditBusinessPage({ params }: PageProps<"/admin/comercios/[id]">) {
  await requireAdmin();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const business = await getBusiness(id);
  if (!business) notFound();

  const [cities, categories, offers, clash] = await Promise.all([
    listCities(),
    listCategories(),
    listOffers(id),
    business.active ? exclusivityClash(business.categoryId, business.cityId, id) : null,
  ]);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <PageHeader title={business.name} back={{ href: "/admin/comercios", label: adminT("businesses.title") }} />

      {clash && (
        <p role="status" className="mb-6 rounded-md bg-sun/25 px-4 py-3 text-sm font-medium">
          {adminT("businesses.form.exclusivity", clash)}
        </p>
      )}

      <div className="grid gap-8 xl:grid-cols-[1fr_380px] xl:items-start">
        <BusinessForm
          action={saveBusiness.bind(null, id)}
          cities={cities.map((c) => ({ value: c.id, label: c.nameEs }))}
          categories={categories.map((c) => ({ value: c.id, label: c.nameEs }))}
          storageEnabled={isStorageConfigured()}
          initial={business}
        />

        <div className="grid gap-6 xl:sticky xl:top-8">
          <Panel title={adminT("offers.title")}>
            {offers.length === 0 ? (
              <p className="mb-4 text-sm text-muted">{adminT("offers.empty")}</p>
            ) : (
              <ul className="mb-5 grid gap-2">
                {offers.map(({ offer, uses }) => {
                  const expired = !!offer.validUntil && offer.validUntil < today;
                  return (
                    <li key={offer.id}>
                      <Link href={`/admin/comercios/${id}/cupones/${offer.id}`} className="block rounded-lg border border-ink/12 p-3 transition-colors hover:border-ink">
                        <span className="block font-semibold">{offer.titleEs}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-muted">
                          <StatusPill active={offer.active && !expired} labels={[adminT("common.active"), expired ? adminT("offers.expired") : adminT("common.inactive")]} />
                          <span>{offer.validUntil ? adminT("offers.until", { date: day.format(new Date(offer.validUntil)) }) : adminT("offers.noEnd")}</span>
                          <span>USD {offer.valueUsd}</span>
                          <span>{adminT("offers.uses", { count: uses })}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            <ButtonLink href={`/admin/comercios/${id}/cupones/nuevo`}>{adminT("offers.new")}</ButtonLink>
          </Panel>

          <DeleteForm action={deleteBusiness.bind(null, id)} label={adminT("businesses.form.delete")} />
        </div>
      </div>
    </>
  );
}
