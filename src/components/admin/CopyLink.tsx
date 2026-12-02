"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

/** Read-only link field with a copy button */
export function CopyLink({ url }: { url: string }) {
  const t = useTranslations("admin.cards");
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="flex flex-wrap gap-2">
      <input readOnly value={url} aria-label={t("link")} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-md border border-ink/25 bg-card px-3 py-2.5 text-sm" />
      <button type="button" onClick={copy} className="h-11 rounded-md border border-ink/25 px-4 text-sm font-semibold hover:border-ink" aria-live="polite">
        {copied ? t("copied") : t("copy")}
      </button>
    </div>
  );
}
