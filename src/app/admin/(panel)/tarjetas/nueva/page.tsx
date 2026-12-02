import { adminT } from "@/lib/admin/i18n";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader } from "@/components/admin/ui";
import { ActionForm, Field, SubmitButton } from "@/components/admin/form";
import { createManualCard } from "../actions";

export default async function NewCardPage() {
  await requireAdmin();
  return (
    <>
      <PageHeader title={adminT("cards.new")} back={{ href: "/admin/tarjetas", label: adminT("cards.title") }} />
      <p className="-mt-4 mb-6 max-w-xl text-muted">{adminT("cards.newIntro")}</p>
      <ActionForm action={createManualCard} className="grid max-w-xl gap-5 rounded-xl border border-ink/12 bg-card p-5 lg:p-6">
        <Field name="name" label={adminT("cards.holderName")} required />
        <Field name="whatsapp" inputMode="tel" label={adminT("cards.holderWhatsapp")} hint={adminT("cards.whatsappHint")} optional />
        <Field name="email" type="email" label={adminT("cards.holderEmail")} optional />
        <div>
          <SubmitButton>{adminT("cards.create")}</SubmitButton>
        </div>
      </ActionForm>
    </>
  );
}
