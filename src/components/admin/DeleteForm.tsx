"use client";

import { useTranslations } from "next-intl";
import type { ActionState } from "@/lib/admin/action-state";
import { ActionForm, SubmitButton } from "./form";

/** Destructive action behind a confirmation dialog */
export function DeleteForm({ action, label }: { action: (state: ActionState, data: FormData) => Promise<ActionState>; label: string }) {
  const t = useTranslations("admin.common");
  return (
    <div
      onSubmitCapture={(e) => {
        if (!window.confirm(t("confirmDelete"))) e.preventDefault();
      }}
    >
      <ActionForm action={action}>
        <SubmitButton variant="danger">{label}</SubmitButton>
      </ActionForm>
    </div>
  );
}
