"use client";

import { createContext, startTransition, useActionState, useContext, useId, useRef } from "react";
import { useTranslations } from "next-intl";
import type { ActionState } from "@/lib/admin/action-state";
import { useFieldError } from "@/lib/useFieldError";

const FormStateContext = createContext<{ state: ActionState; pending: boolean }>({ state: {}, pending: false });

/**
 * Form bound to a server action through useActionState. Field errors
 * returned by the action are shown next to each field automatically.
 *
 * It submits manually instead of using <form action>: React resets
 * uncontrolled fields after a form action, which would wipe what the
 * user typed whenever validation fails. "Add" forms opt into a reset
 * after a successful save with resetOnSuccess.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
}: {
  action: (state: ActionState, data: FormData) => Promise<ActionState>;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const form = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (prev: ActionState, data: FormData) => {
    const next = await action(prev, data);
    if (next.ok && resetOnSuccess) form.current?.reset();
    return next;
  }, {});

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    const cancelled = e.defaultPrevented; // e.g. a confirm() dialog declined upstream
    e.preventDefault();
    if (pending || cancelled) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };

  return (
    <FormStateContext.Provider value={{ state, pending }}>
      <form ref={form} onSubmit={onSubmit} className={className} noValidate>
        {children}
        <FormNotice />
      </form>
    </FormStateContext.Provider>
  );
}

function FormNotice() {
  const { state } = useContext(FormStateContext);
  if (!state.message) return null;
  return (
    <p
      role={state.ok ? "status" : "alert"}
      className={`mt-4 rounded-md px-4 py-3 text-sm font-medium ${
        state.ok ? "bg-reef/12 text-reef-deep" : "bg-coral/12 text-coral-deep"
      }`}
    >
      {state.message}
    </p>
  );
}

const inputClass =
  "w-full rounded-md border border-ink/25 bg-card px-3 py-2.5 text-[15px] text-ink placeholder:text-ink/35 transition-colors focus:border-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-reef aria-[invalid=true]:border-coral";

type FieldProps = {
  name: string;
  label: string;
  hint?: string;
  optional?: boolean;
  className?: string;
} & (
  | ({ as?: "input" } & React.InputHTMLAttributes<HTMLInputElement>)
  | ({ as: "textarea" } & React.TextareaHTMLAttributes<HTMLTextAreaElement>)
  | ({ as: "select"; options: { value: string; label: string }[]; placeholder?: string } & React.SelectHTMLAttributes<HTMLSelectElement>)
);

/** Labelled input/textarea/select with hint and server-side error */
export function Field(props: FieldProps) {
  const t = useTranslations("admin.common");
  const id = useId();
  const { state } = useContext(FormStateContext);
  const [error, dismiss] = useFieldError(state.errors?.[props.name], state);
  const describedBy = [props.hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  const a11y = { id, name: props.name, "aria-invalid": !!error, "aria-describedby": describedBy, onInput: dismiss };

  let control: React.ReactNode;
  if (props.as === "textarea") {
    const { as: _as, label: _l, hint: _h, optional: _o, className: _c, ...rest } = props;
    control = <textarea {...rest} {...a11y} className={`${inputClass} min-h-28 leading-relaxed`} />;
  } else if (props.as === "select") {
    const { as: _as, label: _l, hint: _h, optional: _o, className: _c, options, placeholder, ...rest } = props;
    control = (
      <select {...rest} {...a11y} className={inputClass}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  } else {
    const { as: _as, label: _l, hint: _h, optional: _o, className: _c, ...rest } = props;
    control = <input {...rest} {...a11y} className={inputClass} />;
  }

  return (
    <div className={`grid content-start gap-1.5 ${props.className ?? ""}`}>
      <label htmlFor={id} className="text-sm font-semibold">
        {props.label}
        {props.optional && <span className="ml-1.5 font-normal text-muted">({t("optional")})</span>}
      </label>
      {control}
      {props.hint && (
        <p id={`${id}-hint`} className="text-[13px] text-muted">
          {props.hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-[13px] font-medium text-coral-deep">
          {error}
        </p>
      )}
    </div>
  );
}

export function Checkbox({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  const id = useId();
  return (
    <div className="flex gap-3">
      <input
        id={id}
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 h-5 w-5 shrink-0 accent-ink"
      />
      <div>
        <label htmlFor={id} className="text-sm font-semibold">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-[13px] text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

export function SubmitButton({ children, variant = "primary" }: { children: React.ReactNode; variant?: "primary" | "danger" }) {
  const t = useTranslations("admin.common");
  const { pending } = useContext(FormStateContext);
  return (
    <button
      type="submit"
      disabled={pending}
      className={`inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-semibold transition-colors disabled:opacity-60 ${
        variant === "danger" ? "border border-coral-deep text-coral-deep hover:bg-coral-deep hover:text-paper" : "bg-ink text-paper hover:bg-ink-soft"
      }`}
    >
      {pending ? t("saving") : children}
    </button>
  );
}
