"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { useFieldError } from "@/lib/useFieldError";
import { Link } from "@/components/ui/Link";
import { Faro } from "@/components/graphics/icons";
import type { BuyState } from "@/app/[locale]/(site)/comprar/actions";

type Props = {
  action: (s: BuyState, d: FormData) => Promise<BuyState>;
  priceMxn: number;
  priceUsd: number;
  totalUsd: number;
  places: number;
  /** Towns with partner places, as prose */
  zones: string;
};

/**
 * Checkout form. The order summary is a boarding-pass-like ticket whose
 * passport cover shows the buyer's name as they type it.
 */
export function BuyForm({ action, priceMxn, priceUsd, totalUsd, places, zones }: Props) {
  const t = useTranslations("buy");
  const [state, formAction, pending] = useActionState(action, {});
  const [name, setName] = useState("");
  const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(priceMxn);

  // Manual submit keeps what was typed if validation fails
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_minmax(320px,420px)] lg:items-start">
      <form onSubmit={onSubmit} noValidate className="grid gap-5 rounded-2xl bg-card p-6 shadow-[0_30px_60px_-36px_rgb(20_33_61/0.5)] md:p-8">
        <Input name="name" label={t("name")} placeholder={t("namePlaceholder")} autoComplete="name" error={state.errors?.name} version={state} value={name} onChange={(e) => setName(e.target.value)} required />
        <Input name="whatsapp" type="tel" label={t("whatsapp")} hint={t("whatsappHint")} autoComplete="tel" error={state.errors?.whatsapp} version={state} required />
        <Input name="email" type="email" label={t("email")} optional={t("optional")} autoComplete="email" error={state.errors?.email} version={state} />

        <label className="flex items-start gap-3 text-[15px]">
          <input type="checkbox" name="accept" className="mt-1 h-5 w-5 shrink-0 accent-ink" aria-invalid={!!state.errors?.accept} />
          <span>
            {t.rich("accept", {
              terms: (c) => <Link href="/terminos" className="underline">{c}</Link>,
              privacy: (c) => <Link href="/privacidad" className="underline">{c}</Link>,
            })}
            {state.errors?.accept && <span className="mt-1 block text-[13px] font-semibold text-coral-deep">{state.errors.accept}</span>}
          </span>
        </label>

        {state.message && (
          <p role="alert" className="rounded-md bg-coral/12 px-4 py-3 text-sm font-semibold text-coral-deep">
            {state.message}
          </p>
        )}

        <button type="submit" disabled={pending} className="ticket justify-center disabled:opacity-70" data-cursor-label={t("submit")}>
          {pending ? t("sending") : t("submit")}
          <span className="ticket-stub">{mxn}</span>
        </button>
        <p className="text-[13px] text-muted">{t("secure")}</p>
      </form>

      {/* Order summary as a ticket stub */}
      <aside aria-label={t("summary")} className="lg:sticky lg:top-28">
        <div className="overflow-hidden rounded-2xl bg-ink text-paper shadow-[0_30px_60px_-30px_rgb(20_33_61/0.7)]">
          <div className="flex items-center gap-5 p-6">
            <div className="relative grid h-36 w-[100px] shrink-0 place-items-center rounded-[8px] bg-[linear-gradient(135deg,#1b2b4f,#0c1528)] shadow-lg ring-1 ring-sun/40">
              <svg viewBox="0 0 60 60" className="h-12 w-12 text-sun" aria-hidden="true">
                <circle cx="30" cy="30" r="27" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <Faro x={10} y={8} size={40} />
              </svg>
              <span className="absolute bottom-2 left-1 right-1 truncate text-center font-display text-[11px] text-sun" aria-live="polite">
                {name || t("holderPlaceholder")}
              </span>
            </div>
            <div>
              <p className="eyebrow text-sun">{t("summary")}</p>
              <p className="mt-1 font-display text-2xl leading-tight">{t("item")}</p>
              <p className="mt-1 text-sm text-paper/75">
                {t("holderPreview")}: {name || "—"}
              </p>
            </div>
          </div>
          <div className="border-t border-dashed border-paper/25 px-6 py-4 text-sm">
            <ul className="grid gap-1.5 text-paper/85">
              <li>✦ {t("perks", { total: totalUsd })}</li>
              <li>✦ {t("places", { count: places, zones })}</li>
              <li>✦ {t("noExpiry")}</li>
            </ul>
          </div>
          <div className="flex items-end justify-between border-t border-dashed border-paper/25 bg-paper/5 px-6 py-5">
            <span className="eyebrow text-paper/70">{t("total")}</span>
            <span className="text-right">
              <span className="block font-display text-4xl text-sun">{mxn}</span>
              <span className="text-sm text-paper/70">≈ USD {priceUsd}</span>
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Input({
  label,
  hint,
  error: rawError,
  version,
  optional,
  ...rest
}: { name: string; label: string; hint?: string; error?: string; version?: unknown; optional?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [error, dismiss] = useFieldError(rawError, version);
  const describedBy = [hint && `${id}-h`, error && `${id}-e`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="ml-1.5 font-normal text-muted">({optional})</span>}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        onInput={dismiss}
        className="rounded-lg border-[1.5px] border-ink/25 bg-paper/50 px-4 py-3 text-[16px] transition-[border-color,box-shadow] placeholder:text-ink/35 focus:border-ink focus:shadow-[0_0_0_4px_rgb(246_196_69/0.45)] focus:outline-none aria-[invalid=true]:border-coral-deep"
        {...rest}
      />
      {hint && <p id={`${id}-h`} className="text-[13px] text-muted">{hint}</p>}
      {error && <p id={`${id}-e`} className="text-[13px] font-semibold text-coral-deep">{error}</p>}
    </div>
  );
}
