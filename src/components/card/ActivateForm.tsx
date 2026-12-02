"use client";

import { startTransition, useActionState, useId } from "react";
import { useTranslations } from "next-intl";
import { useFieldError } from "@/lib/useFieldError";
import { Link } from "@/components/ui/Link";
import { PassportCover } from "@/components/graphics/PassportCover";
import type { ActivateState } from "@/app/[locale]/(card)/tarjeta/[token]/actions";

/** First scan of a physical card: register it to whoever holds it */
export function ActivateForm({ action }: { action: (s: ActivateState, d: FormData) => Promise<ActivateState> }) {
  const t = useTranslations("card.activate");
  const [state, formAction, pending] = useActionState(action, {});

  // Manual submit keeps what was typed if validation fails
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <section className="mx-auto grid min-h-svh max-w-[480px] content-center gap-8 px-5 py-10 text-paper">
      <PassportCover className="mx-auto w-32 -rotate-6" title="" />
      <div>
        <p className="eyebrow text-sun">{t("kicker")}</p>
        <h1 className="mt-2 font-display text-[40px] leading-none">{t("title")}</h1>
        <p className="mt-3 text-paper/85">{t("text")}</p>
      </div>
      <form onSubmit={onSubmit} noValidate className="grid gap-4 rounded-2xl bg-paper p-5 text-ink">
        <Input name="name" label={t("name")} autoComplete="name" error={state.errors?.name} version={state} required />
        <Input name="whatsapp" type="tel" label={t("whatsapp")} hint={t("whatsappHint")} autoComplete="tel" error={state.errors?.whatsapp} version={state} required />
        <Input name="email" type="email" label={t("email")} optional={t("optional")} autoComplete="email" error={state.errors?.email} version={state} />
        <p className="text-[13px] text-muted">
          {t.rich("consent", {
            terms: (c) => <Link href="/terminos" className="underline">{c}</Link>,
            privacy: (c) => <Link href="/privacidad" className="underline">{c}</Link>,
          })}
        </p>
        {state.message && (
          <p role="alert" className="rounded-md bg-coral/12 px-3 py-2 text-sm font-semibold text-coral-deep">
            {state.message}
          </p>
        )}
        <button type="submit" disabled={pending} className="ticket justify-center disabled:opacity-60">
          {pending ? t("sending") : t("submit")}
        </button>
      </form>
    </section>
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
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="ml-1.5 font-normal text-muted">({optional})</span>}
      </label>
      <input
        id={id}
        aria-invalid={!!error}
        aria-describedby={describedBy}
        onInput={dismiss}
        className="rounded-lg border-[1.5px] border-ink/25 bg-card px-4 py-3 text-[16px] focus:border-ink focus:shadow-[0_0_0_4px_rgb(246_196_69/0.45)] focus:outline-none aria-[invalid=true]:border-coral-deep"
        {...rest}
      />
      {hint && <p id={`${id}-h`} className="text-[13px] text-muted">{hint}</p>}
      {error && <p id={`${id}-e`} className="text-[13px] font-semibold text-coral-deep">{error}</p>}
    </div>
  );
}
