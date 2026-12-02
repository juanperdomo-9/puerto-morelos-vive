"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Faro } from "@/components/graphics/icons";

type NavKey = "home" | "businesses" | "cards" | "batches" | "sales" | "applications" | "settings";

// href null = section shown as "Pronto" (not built yet)
const ITEMS: { href: string | null; key: NavKey }[] = [
  { href: "/admin", key: "home" },
  { href: "/admin/comercios", key: "businesses" },
  { href: "/admin/tarjetas", key: "cards" },
  { href: "/admin/lotes", key: "batches" },
  { href: "/admin/ventas", key: "sales" },
  { href: "/admin/solicitudes", key: "applications" },
  { href: "/admin/ajustes", key: "settings" },
];

export function Sidebar({ adminName, logout }: { adminName: string; logout: () => Promise<void> }) {
  const t = useTranslations("admin.nav");
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/admin" ? pathname === href : pathname.startsWith(href));

  return (
    <aside className="border-b border-ink/12 bg-ink text-paper lg:sticky lg:top-0 lg:h-svh lg:border-r lg:border-b-0">
      <div className="flex h-full flex-col gap-6 p-4 lg:p-6">
        <Link href="/admin" className="flex items-center gap-2.5">
          <svg viewBox="0 0 60 60" className="h-9 w-9 text-sun" aria-hidden="true">
            <circle cx="30" cy="30" r="28" fill="none" stroke="currentColor" strokeWidth="2" />
            <Faro x={12} y={10} size={36} />
          </svg>
          <span className="font-display text-lg leading-none">
            Puerto Morelos
            <br />
            Vive<span className="text-coral">!</span>
          </span>
        </Link>

        <nav aria-label={t("label")} className="-mx-1 flex gap-1 overflow-x-auto lg:mx-0 lg:flex-col">
          {ITEMS.map((item) =>
            item.href ? (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="shrink-0 rounded-md px-3 py-2 text-[15px] transition-colors hover:bg-paper/10 aria-[current=page]:bg-sun aria-[current=page]:font-semibold aria-[current=page]:text-ink"
              >
                {t(item.key)}
              </Link>
            ) : (
              <span key={item.key} className="flex shrink-0 items-center justify-between gap-3 rounded-md px-3 py-2 text-[15px] text-paper/45">
                {t(item.key)}
                <span className="rounded-full border border-paper/25 px-2 text-[11px] uppercase tracking-wider">{t("soon")}</span>
              </span>
            ),
          )}
        </nav>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-paper/15 pt-4 text-sm lg:mt-auto lg:grid lg:gap-3">
          <span className="text-paper/70">{adminName}</span>
          <a href="/es" target="_blank" rel="noopener" className="w-fit text-paper/70 underline-offset-4 hover:text-sun hover:underline">
            {t("viewSite")} ↗
          </a>
          <form action={logout}>
            <button type="submit" className="text-paper/70 underline-offset-4 hover:text-sun hover:underline">
              {t("logout")}
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
