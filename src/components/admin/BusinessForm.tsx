"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { ActionState } from "@/lib/admin/action-state";
import { ActionForm, Checkbox, Field, SubmitButton } from "./form";

type Option = { value: string; label: string };
type BusinessValues = {
  name: string;
  slug: string;
  cityId: string;
  categoryId: string;
  taglineEs: string;
  taglineEn: string;
  guideEs: string;
  guideEn: string;
  address: string;
  mapsUrl: string;
  instagram: string;
  whatsapp: string;
  pin: string;
  photos: string[];
  active: boolean;
};

const randomPin = () => String(Math.floor(Math.random() * 10000)).padStart(4, "0");

export function BusinessForm({
  action,
  initial,
  cities,
  categories,
  storageEnabled,
}: {
  action: (state: ActionState, data: FormData) => Promise<ActionState>;
  initial?: BusinessValues;
  cities: Option[];
  categories: Option[];
  storageEnabled: boolean;
}) {
  const t = useTranslations("admin");
  const v = initial;

  return (
    <ActionForm action={action} className="grid gap-6">
      <Section title={t("businesses.form.sectionMain")}>
        <div className="grid gap-5 md:grid-cols-2">
          <Field name="name" label={t("businesses.form.name")} defaultValue={v?.name} required />
          <Field name="slug" label={t("businesses.form.slug")} hint={t("businesses.form.slugHint")} defaultValue={v?.slug} optional />
          <Field as="select" name="cityId" label={t("businesses.form.city")} options={cities} placeholder={t("businesses.form.choose")} defaultValue={v?.cityId ?? ""} required />
          <Field as="select" name="categoryId" label={t("businesses.form.category")} options={categories} placeholder={t("businesses.form.choose")} defaultValue={v?.categoryId ?? ""} required />
        </div>
        <div className="mt-5">
          <Checkbox name="active" label={t("businesses.form.active")} hint={t("businesses.form.activeHint")} defaultChecked={v?.active ?? true} />
        </div>
      </Section>

      <Section title={t("businesses.form.sectionGuide")}>
        <div className="grid gap-5 md:grid-cols-2">
          <Field name="taglineEs" label={t("businesses.form.taglineEs")} hint={t("businesses.form.taglineHint")} defaultValue={v?.taglineEs} maxLength={140} optional />
          <Field name="taglineEn" label={t("businesses.form.taglineEn")} defaultValue={v?.taglineEn} maxLength={140} optional />
          <Field as="textarea" name="guideEs" label={t("businesses.form.guideEs")} hint={t("businesses.form.guideHint")} defaultValue={v?.guideEs} rows={6} optional />
          <Field as="textarea" name="guideEn" label={t("businesses.form.guideEn")} defaultValue={v?.guideEn} rows={6} optional />
        </div>
      </Section>

      <Section title={t("businesses.form.sectionContact")}>
        <div className="grid gap-5 md:grid-cols-2">
          <Field name="address" label={t("businesses.form.address")} defaultValue={v?.address} optional />
          <Field name="mapsUrl" type="url" label={t("businesses.form.mapsUrl")} defaultValue={v?.mapsUrl} optional />
          <Field name="instagram" label={t("businesses.form.instagram")} hint={t("businesses.form.instagramHint")} defaultValue={v?.instagram} optional />
          <Field name="whatsapp" inputMode="tel" label={t("businesses.form.whatsapp")} hint={t("businesses.form.whatsappHint")} defaultValue={v?.whatsapp} optional />
        </div>
      </Section>

      <Section title={t("businesses.form.sectionPin")}>
        <PinField initial={v?.pin} />
      </Section>

      <Section title={t("businesses.form.sectionPhotos")}>
        {storageEnabled ? (
          <PhotosField initial={v?.photos ?? []} name={v?.name ?? ""} />
        ) : (
          <p className="text-sm text-muted">{t("businesses.form.photosDisabled")}</p>
        )}
      </Section>

      <div>
        <SubmitButton>{t("common.save")}</SubmitButton>
      </div>
    </ActionForm>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-xl border border-ink/12 bg-card p-5 lg:p-6">
      <legend className="sr-only">{title}</legend>
      <h2 aria-hidden="true" className="mb-5 text-lg font-semibold">
        {title}
      </h2>
      {children}
    </fieldset>
  );
}

function PinField({ initial }: { initial?: string }) {
  const t = useTranslations("admin.businesses.form");
  // New businesses get a suggestion generated on the server (no hydration mismatch)
  const [pin, setPin] = useState(initial ?? "");
  return (
    <div className="flex flex-wrap items-start gap-3">
      <Field
        name="pin"
        label={t("pin")}
        hint={t("pinHint")}
        inputMode="numeric"
        maxLength={4}
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
        className="w-full max-w-md [&_input]:max-w-40 [&_input]:font-display [&_input]:text-2xl [&_input]:tracking-[0.4em]"
        required
      />
      <button type="button" onClick={() => setPin(randomPin())} className="mt-[26px] h-11 rounded-md border border-ink/25 px-4 text-sm font-semibold hover:border-ink">
        {t("generatePin")}
      </button>
    </div>
  );
}

/** Resizes an image in the browser to WebP (max 1800px) before upload */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = new OffscreenCanvas(Math.round(bitmap.width * scale), Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await canvas.convertToBlob({ type: "image/webp", quality: 0.82 });
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
}

function PhotosField({ initial, name }: { initial: string[]; name: string }) {
  const t = useTranslations("admin.businesses.form");
  const [kept, setKept] = useState(initial);
  const [previews, setPreviews] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])];
    const small = await Promise.all(files.map(shrink));
    // Swap the picked files for the resized ones in the same input
    const dt = new DataTransfer();
    small.forEach((f) => dt.items.add(f));
    input.current!.files = dt.files;
    setPreviews(small.map((f) => URL.createObjectURL(f)));
  };

  return (
    <div className="grid gap-4">
      <p className="text-[13px] text-muted">{t("photosHint")}</p>
      {kept.length + previews.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kept.map((url, i) => (
            <li key={url} className="relative overflow-hidden rounded-lg border border-ink/12">
              <input type="hidden" name="keepPhoto" value={url} />
              {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of remote storage URL */}
              <img src={url} alt={t("photoAlt", { n: i + 1, name })} className="aspect-[4/3] w-full object-cover" />
              <button
                type="button"
                onClick={() => setKept((k) => k.filter((u) => u !== url))}
                className="absolute right-2 top-2 rounded-full bg-ink/85 px-2.5 py-1 text-xs font-semibold text-paper"
              >
                {t("removePhoto")}
              </button>
            </li>
          ))}
          {previews.map((src, i) => (
            <li key={src} className="overflow-hidden rounded-lg border border-dashed border-reef">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={src} alt={t("photoAlt", { n: kept.length + i + 1, name })} className="aspect-[4/3] w-full object-cover" />
            </li>
          ))}
        </ul>
      )}
      <label className="w-fit cursor-pointer rounded-md border border-ink/25 px-4 py-2.5 text-sm font-semibold hover:border-ink">
        {t("upload")}
        <input ref={input} type="file" name="newPhotos" accept="image/*" multiple onChange={onPick} className="sr-only" />
      </label>
    </div>
  );
}
