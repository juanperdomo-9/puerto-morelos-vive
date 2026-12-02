import { notFound } from "next/navigation";
import { adminT } from "@/lib/admin/i18n";
import { getBusiness, getOffer } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { OfferForm } from "@/components/admin/OfferForm";
import { DeleteForm } from "@/components/admin/DeleteForm";
import { deleteOffer, saveOffer } from "../actions";

const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

export default async function EditOfferPage({ params }: PageProps<"/admin/comercios/[id]/cupones/[offerId]">) {
  await requireAdmin();
  const { id, offerId } = await params;
  if (!isUuid(id) || !isUuid(offerId)) notFound();
  const [business, offer] = await Promise.all([getBusiness(id), getOffer(offerId)]);
  if (!business || !offer || offer.businessId !== id) notFound();

  return (
    <>
      <PageHeader title={adminT("offers.edit")} back={{ href: `/admin/comercios/${id}`, label: business.name }} />
      <OfferForm action={saveOffer.bind(null, id, offerId)} initial={offer} />
      <div className="mt-6">
        <DeleteForm action={deleteOffer.bind(null, id, offerId)} label={adminT("offers.delete")} />
      </div>
    </>
  );
}
