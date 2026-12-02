"use client";

import { useTranslations } from "next-intl";
import type { ActionState } from "@/lib/admin/action-state";
import { ActionForm, Checkbox, Field, SubmitButton } from "./form";

type OfferValues = {
  titleEs: string;
  titleEn: string;
  termsEs: string;
  termsEn: string;
  valueUsd: number;
  validUntil: string | null;
  active: boolean;
};

export function OfferForm({ action, initial }: { action: (state: ActionState, data: FormData) => Promise<ActionState>; initial?: OfferValues }) {
  const t = useTranslations("admin");
  return (
    <ActionForm action={action} className="grid max-w-3xl gap-5 rounded-xl border border-ink/12 bg-card p-5 lg:p-6">
      <div className="grid gap-5 md:grid-cols-2">
        <Field name="titleEs" label={t("offers.titleEs")} placeholder={t("offers.titlePlaceholder")} defaultValue={initial?.titleEs} maxLength={120} required />
        <Field name="titleEn" label={t("offers.titleEn")} defaultValue={initial?.titleEn} maxLength={120} required />
        <Field as="textarea" name="termsEs" label={t("offers.termsEs")} hint={t("offers.termsHint")} defaultValue={initial?.termsEs} rows={3} optional />
        <Field as="textarea" name="termsEn" label={t("offers.termsEn")} defaultValue={initial?.termsEn} rows={3} optional />
        <Field name="valueUsd" type="number" min={0} step={1} inputMode="numeric" label={t("offers.valueUsd")} hint={t("offers.valueHint")} defaultValue={initial?.valueUsd ?? 0} required />
        <Field name="validUntil" type="date" label={t("offers.validUntil")} hint={t("offers.validHint")} defaultValue={initial?.validUntil ?? ""} optional />
      </div>
      <Checkbox name="active" label={t("offers.active")} defaultChecked={initial?.active ?? true} />
      <div>
        <SubmitButton>{t("common.save")}</SubmitButton>
      </div>
    </ActionForm>
  );
}
