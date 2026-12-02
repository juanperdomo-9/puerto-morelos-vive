"use client";

import { useTransition } from "react";

/** Small button that runs a server action after a confirm() dialog */
export function ConfirmButton({
  action,
  confirm,
  label,
  danger,
}: {
  action: () => Promise<void>;
  confirm: string;
  label: string;
  danger?: boolean;
}) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => window.confirm(confirm) && start(() => action())}
      className={`h-10 rounded-md px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${
        danger ? "border border-coral-deep text-coral-deep hover:bg-coral-deep hover:text-paper" : "border border-ink/25 hover:border-ink"
      }`}
    >
      {label}
    </button>
  );
}
