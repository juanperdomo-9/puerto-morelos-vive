"use client";

import { useTranslations } from "next-intl";
import type { ActionState } from "@/lib/admin/action-state";
import { ActionForm, Field, SubmitButton } from "./form";

type Action = (state: ActionState, data: FormData) => Promise<ActionState>;

export function GeneralForm({ action, price, priceUsd, contact }: { action: Action; price: number; priceUsd: number; contact: { name: string; whatsapp: string } }) {
  const t = useTranslations("admin.settings");
  return (
    <ActionForm action={action} className="grid gap-5">
      <div className="grid gap-5 md:grid-cols-2">
        <Field name="cardPriceMxn" type="number" min={1} inputMode="numeric" label={t("priceMxn")} hint={t("priceHint")} defaultValue={price} required />
        <Field name="cardPriceUsd" type="number" min={1} inputMode="numeric" label={t("priceUsd")} hint={t("priceUsdHint")} defaultValue={priceUsd} required />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <Field name="contactName" label={t("contactName")} defaultValue={contact.name} required />
        <Field name="contactWhatsapp" inputMode="tel" label={t("contactWhatsapp")} hint={t("whatsappHint")} defaultValue={contact.whatsapp} />
      </div>
      <div>
        <SaveButton />
      </div>
    </ActionForm>
  );
}

/**
 * One editable town or category row. With no `initial` it is the "add"
 * row. Categories also pick the emblem drawn on their stamps.
 */
export function NamedRowForm({
  action,
  initial,
  icons,
  submitLabel,
}: {
  action: Action;
  initial?: { nameEs: string; nameEn: string; slug: string; iconKey?: string };
  icons?: string[];
  submitLabel?: string;
}) {
  const t = useTranslations("admin.settings");
  return (
    <ActionForm action={action} resetOnSuccess={!initial} className={`grid items-start gap-3 ${icons ? "md:grid-cols-[1fr_1fr_1fr_140px_auto]" : "md:grid-cols-[1fr_1fr_1fr_auto]"}`}>
      <Field name="nameEs" label={t("nameEs")} defaultValue={initial?.nameEs} required />
      <Field name="nameEn" label={t("nameEn")} defaultValue={initial?.nameEn} required />
      <Field name="slug" label={t("slug")} defaultValue={initial?.slug} optional />
      {icons && (
        <Field as="select" name="iconKey" label={t("icon")} options={icons.map((i) => ({ value: i, label: i }))} defaultValue={initial?.iconKey ?? icons[0]} />
      )}
      <div className="md:mt-[26px]">
        <SaveButton label={submitLabel} />
      </div>
    </ActionForm>
  );
}

export function AddMemberForm({ action }: { action: Action }) {
  const t = useTranslations("admin.settings");
  return (
    <ActionForm action={action} resetOnSuccess className="grid items-start gap-3 md:grid-cols-[1fr_1fr_1fr_auto]">
      <Field name="name" label={t("memberName")} autoComplete="off" required />
      <Field name="email" type="email" label={t("memberEmail")} autoComplete="off" required />
      <Field name="password" type="password" label={t("memberPassword")} hint={t("passwordHint")} autoComplete="new-password" required />
      <div className="md:mt-[26px]">
        <SaveButton label={t("addMember")} />
      </div>
    </ActionForm>
  );
}

export function PasswordForm({ action }: { action: Action }) {
  const t = useTranslations("admin.settings");
  return (
    <ActionForm action={action} resetOnSuccess className="grid max-w-xl items-start gap-3 md:grid-cols-[1fr_1fr_auto]">
      <Field name="current" type="password" label={t("currentPassword")} autoComplete="current-password" required />
      <Field name="next" type="password" label={t("newPassword")} hint={t("passwordShort")} autoComplete="new-password" required />
      <div className="md:mt-[26px]">
        <SaveButton label={t("changePassword")} />
      </div>
    </ActionForm>
  );
}

function SaveButton({ label }: { label?: string }) {
  const t = useTranslations("admin.common");
  return <SubmitButton>{label ?? t("save")}</SubmitButton>;
}
