"use client";

import { useTransition } from "react";
import { useParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

/**
 * ES / EN toggle drawn as a small rubber stamp. Switching flips the stamp
 * while the other language loads; next-intl stores the choice in a cookie.
 */
export function LangSwitch({ className }: { className?: string }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const other = routing.locales.find((l) => l !== locale)!;
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const [pending, startTransition] = useTransition();

  const change = () =>
    startTransition(() => {
      // @ts-expect-error -- pathname and params always come from the current route
      router.replace({ pathname, params }, { locale: other, scroll: false });
    });

  return (
    <button
      type="button"
      onClick={change}
      // Accessible name starts with the visible codes (WCAG "label in name")
      aria-label={t("a11y.langSwitch", { current: locale.toUpperCase(), other: other.toUpperCase(), lang: t(`lang.${other}`) })}
      className={`group relative grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-current text-[12px] font-bold tracking-[0.08em] transition-transform duration-500 ease-[var(--ease-stamp)] hover:-rotate-12 ${pending ? "[transform:rotateY(180deg)]" : ""} ${className ?? ""}`}
    >
      <span aria-hidden="true" className="absolute inset-[3px] rounded-full border border-dashed border-current opacity-50" />
      <span aria-hidden="true" className="flex flex-col leading-none">
        <span>{locale.toUpperCase()}</span>{" "}
        <span className="text-[9px] opacity-55 transition-opacity group-hover:opacity-100">{other.toUpperCase()}</span>
      </span>
    </button>
  );
}
