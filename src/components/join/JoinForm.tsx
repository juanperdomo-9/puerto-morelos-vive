"use client";

import { startTransition, useActionState, useId } from "react";
import { useTranslations } from "next-intl";
import { useFieldError } from "@/lib/useFieldError";
import { Link } from "@/components/ui/Link";
import { Stamp } from "@/components/graphics/Stamp";
import type { JoinState } from "@/app/[locale]/(site)/sumate/actions";

type Option = { value: string; label: string };

/**
 * Application form. On success it folds away like a letter and a
 * "received" stamp lands in its place.
 */
export function JoinForm({ action, cities }: { action: (s: JoinState, d: FormData) => Promise<JoinState>; cities: Option[] }) {
  const t = useTranslations("join");
  const [state, formAction, pending] = useActionState(action, {});

  // Manual submit keeps typed values if validation fails (no form reset)
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  if (state.ok) {
    return (
      <div role="status" className="join-sent grid justify-items-center gap-6 rounded-2xl bg-card p-10 text-center">
        <div className="join-stamp w-36 text-reef">
          <Stamp id="join-ok" text="PUERTO MORELOS VIVE! · ✓ · " emblem="faro" shape="double" />
        </div>
        <p className="font-display text-4xl">{t("successTitle")}</p>
        <p className="max-w-sm text-lg text-ink-soft">{t("successText")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5 rounded-2xl bg-card p-6 shadow-[0_30px_60px_-36px_rgb(20_33_61/0.5)] md:p-8">
      <div className="grid gap-5 md:grid-cols-2">
        <Input name="businessName" label={t("businessName")} error={state.errors?.businessName} version={state} autoComplete="organization" required />
        <Input name="categoryText" label={t("category")} placeholder={t("categoryPlaceholder")} error={state.errors?.categoryText} version={state} required />
        <Select name="cityId" label={t("city")} options={cities} placeholder={t("choose")} />
        <Input name="contactName" label={t("contactName")} error={state.errors?.contactName} version={state} autoComplete="name" required />
        <Input name="whatsapp" type="tel" label={t("whatsapp")} hint={t("whatsappHint")} error={state.errors?.whatsapp} version={state} autoComplete="tel" required />
        <Input name="email" type="email" label={t("email")} optionalLabel={t("optional")} error={state.errors?.email} version={state} autoComplete="email" />
      </div>
      <Input name="proposedOffer" label={t("offer")} placeholder={t("offerPlaceholder")} optionalLabel={t("optional")} />
      <Input as="textarea" name="message" label={t("message")} optionalLabel={t("optional")} />

      {/* Honeypot, hidden from people and assistive tech */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <p className="text-sm text-muted">
        {t.rich("consent", {
          link: (chunks) => (
            <Link href="/privacidad" className="underline underline-offset-2 hover:text-ink">
              {chunks}
            </Link>
          ),
        })}
      </p>

      {state.message && (
        <p role="alert" className="rounded-md bg-coral/12 px-4 py-3 text-sm font-medium text-coral-deep">
          {state.message}
        </p>
      )}

      <div>
        <button type="submit" disabled={pending} className="ticket disabled:opacity-60" data-cursor-label={t("submit")}>
          {pending ? t("sending") : t("submit")}
        </button>
      </div>
    </form>
  );
}

const fieldClass =
  "peer w-full rounded-lg border-[1.5px] border-ink/25 bg-paper/50 px-4 py-3 text-[16px] transition-[border-color,box-shadow] placeholder:text-ink/35 focus:border-ink focus:shadow-[0_0_0_4px_rgb(246_196_69/0.45)] focus:outline-none aria-[invalid=true]:border-coral-deep";

function Input({
  as,
  label,
  hint,
  error: rawError,
  version,
  optionalLabel,
  ...rest
}: {
  as?: "textarea";
  name: string;
  label: string;
  hint?: string;
  error?: string;
  version?: unknown;
  optionalLabel?: string;
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();
  const [error, dismiss] = useFieldError(rawError, version);
  const describedBy = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined;
  const props = { id, "aria-invalid": !!error, "aria-describedby": describedBy, onInput: dismiss, className: fieldClass, ...rest };
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optionalLabel && <span className="ml-1.5 font-normal text-muted">({optionalLabel})</span>}
      </label>
      {as === "textarea" ? <textarea rows={4} {...props} /> : <input {...props} />}
      {hint && <p id={`${id}-h`} className="text-[13px] text-muted">{hint}</p>}
      {error && <p id={`${id}-e`} className="text-[13px] font-medium text-coral-deep">{error}</p>}
    </div>
  );
}

function Select({ name, label, options, placeholder }: { name: string; label: string; options: Option[]; placeholder: string }) {
  const id = useId();
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <select id={id} name={name} defaultValue="" className={fieldClass}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
