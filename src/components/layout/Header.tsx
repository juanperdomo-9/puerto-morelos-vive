"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { Link } from "@/components/ui/Link";
import { Magnetic } from "@/components/motion/Magnetic";
import { useLenis } from "@/components/motion/SmoothScroll";
import { Guilloche } from "@/components/graphics/Guilloche";
import { Faro } from "@/components/graphics/icons";
import { LangSwitch } from "./LangSwitch";

const NAV = [
  { href: "/comercios", key: "places" },
  { href: { pathname: "/", hash: "como-funciona" }, key: "how" },
  { href: "/sumate", key: "join" },
] as const;

/** Wordmark used until the official logo file arrives */
function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 60 60" className="h-10 w-10 text-ink" aria-hidden="true">
        <circle cx="30" cy="30" r="28" fill="none" stroke="currentColor" strokeWidth="2" />
        <circle cx="30" cy="30" r="23" fill="none" stroke="currentColor" strokeWidth="0.8" strokeDasharray="2 2.5" />
        <Faro x={12} y={10} size={36} />
      </svg>
      <span className="font-display text-[19px] leading-[0.95]">
        Puerto Morelos
        <br />
        Vive<span className="text-coral">!</span>
      </span>
    </span>
  );
}

export function Header() {
  const t = useTranslations();
  const pathname = usePathname();
  const lenis = useLenis();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  // Hide on scroll down, show on scroll up (rAF-throttled)
  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 12);
        setHidden(y > 160 && y > last);
        last = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu when the route changes (state adjusted during render)
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Lock scroll, move focus and listen for Escape while the menu is open
  useEffect(() => {
    if (!open) return;
    lenis?.stop();
    document.body.style.overflow = "hidden";
    firstLink.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      lenis?.start();
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [open, lenis]);

  return (
    <header
      style={{ viewTransitionName: "site-header" }}
      className={`fixed inset-x-0 top-0 z-50 transition-[translate,background-color,box-shadow] duration-500 ease-[var(--ease-out-soft)] ${
        hidden && !open ? "-translate-y-full" : ""
      } ${scrolled && !open ? "bg-paper/85 shadow-[0_1px_0_rgb(20_33_61/0.12)] backdrop-blur-md" : ""}`}
    >
      <div className="wrap flex h-[var(--header-h)] items-center gap-6">
        <Link href="/" aria-label={t("a11y.home")} className="relative z-10 rounded-sm">
          <Wordmark />
        </Link>

        <nav aria-label={t("a11y.mainNav")} className="ml-auto hidden items-center gap-8 text-[15px] font-medium lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className="bg-[linear-gradient(var(--color-sun),var(--color-sun))] bg-[length:0_7px] bg-[position:0_88%] bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_7px]"
            >
              {t(`nav.${item.key}`)}
            </Link>
          ))}
        </nav>

        <div className="relative z-10 ml-auto flex items-center gap-3 lg:ml-0">
          <LangSwitch />
          <Magnetic>
            <Link href="/comprar" data-cursor-label={t("cursor.stamp")} className="inline-flex h-11 items-center rounded-full bg-ink px-5 text-[14px] font-semibold text-paper transition-colors hover:bg-coral">
              {t("nav.buy")}
            </Link>
          </Magnetic>
          <button
            ref={toggle}
            type="button"
            className="grid h-11 w-11 place-items-center lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? t("a11y.closeMenu") : t("a11y.openMenu")}
            onClick={() => setOpen((v) => !v)}
          >
            <span aria-hidden="true" className="relative block h-3 w-6">
              <span className={`absolute left-0 h-[2px] w-full bg-ink transition-transform duration-300 ${open ? "top-[5px] rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-[2px] bg-ink transition-all duration-300 ${open ? "top-[5px] w-full -rotate-45" : "top-[10px] w-4"}`} />
            </span>
          </button>
        </div>
      </div>

      {/* Mobile menu: a passport page sliding up */}
      <div
        id="mobile-menu"
        inert={!open}
        className={`fixed inset-0 bg-paper bg-[image:var(--paper-grain)] transition-[clip-path] duration-700 ease-[var(--ease-out-soft)] lg:hidden ${
          open ? "[clip-path:inset(0_0_0_0)]" : "[clip-path:inset(100%_0_0_0)]"
        }`}
      >
        <Guilloche className="pointer-events-none absolute -right-24 bottom-10 w-[420px] text-reef opacity-25" />
        <nav aria-label={t("a11y.mobileNav")} className="wrap flex h-full flex-col justify-center gap-2 pt-[var(--header-h)]">
          {[...NAV, { href: "/comprar", key: "buy" } as const].map((item, i) => (
            <Link
              key={item.key}
              ref={i === 0 ? firstLink : undefined}
              href={item.href}
              style={{ transitionDelay: open ? `${150 + i * 70}ms` : "0ms" }}
              className={`flex items-baseline gap-4 border-b border-ink/15 py-4 font-display text-[44px] leading-none transition-[translate,opacity] duration-700 ease-[var(--ease-out-soft)] ${
                open ? "translate-y-0 opacity-100" : "translate-y-8 opacity-0"
              }`}
            >
              <span className="font-sans text-[12px] font-semibold tracking-[0.2em] text-coral-deep">0{i + 1}</span>
              {t(`nav.${item.key}`)}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
