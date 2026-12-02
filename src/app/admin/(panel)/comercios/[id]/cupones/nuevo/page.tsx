import { notFound } from "next/navigation";
import { adminT } from "@/lib/admin/i18n";
import { getBusiness } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { OfferForm } from "@/components/admin/OfferForm";
import { saveOffer } from "../actions";

export default async function NewOfferPage({ params }: PageProps<"/admin/comercios/[id]/cupones/nuevo">) {
  await requireAdmin();
  const { id } = await params;
  const business = /^[0-9a-f-]{36}$/i.test(id) ? await getBusiness(id) : null;
  if (!business) notFound();

  return (
    <>
      <PageHeader title={adminT("offers.new")} back={{ href: `/admin/comercios/${id}`, label: business.name }} />
      <OfferForm action={saveOffer.bind(null, id, null)} />
    </>
  );
}
