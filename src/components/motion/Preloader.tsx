"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { gsap, useGSAP } from "@/lib/gsap";
import { PassportCover } from "@/components/graphics/PassportCover";
import { Stamp } from "@/components/graphics/Stamp";

export const PRELOADED_EVENT = "pmv:preloaded";
const SEEN_KEY = "pmv-pre";

/**
 * First-visit intro (≤1.6 s): serial number counts up, a stamp hits the
 * passport cover, the cover swings open and the sheet lifts to reveal
 * the page. Skipped on later visits in the session, on phones and for
 * reduced motion (decided before paint by the inline script in the layout).
 */
export function Preloader() {
  const t = useTranslations("preloader");
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useGSAP(
    () => {
      const html = document.documentElement;
      if (html.classList.contains("no-preload")) {
        setGone(true);
        return;
      }
      html.classList.add("is-preloading");

      const serial = root.current!.querySelector<HTMLElement>("[data-serial]")!;
      const n = { v: 0 };
      const release = () => {
        html.classList.remove("is-preloading");
        window.dispatchEvent(new Event(PRELOADED_EVENT));
      };

      gsap
        .timeline({
          onComplete: () => {
            try {
              sessionStorage.setItem(SEEN_KEY, "1");
            } catch {}
            setGone(true);
          },
        })
        .to(n, {
          v: 2026,
          duration: 0.8,
          ease: "power2.inOut",
          onUpdate: () => {
            serial.textContent = String(Math.round(n.v)).padStart(4, "0");
          },
        }, 0)
        .to("[data-cover]", { rotateY: -112, duration: 0.55, ease: "power3.in" }, 1.08)
        .add(release, 1.1)
        .to(root.current, { clipPath: "inset(0 0 100% 0)", duration: 0.6, ease: "expo.inOut" }, 1.05);
    },
    { scope: root },
  );

  if (gone) return null;

  return (
    <div
      ref={root}
      id="preloader"
      role="status"
      aria-label={t("label")}
      className="fixed inset-0 z-[300] grid place-items-center bg-ink text-paper"
      style={{ clipPath: "inset(0 0 0% 0)" }}
    >
      <div className="grid justify-items-center gap-6" aria-hidden="true">
        <div className="relative [perspective:900px]">
          <div data-cover className="preloader-cover origin-left [transform-style:preserve-3d]">
            <PassportCover className="w-[168px] drop-shadow-2xl" title="" />
          </div>
          <div className="preloader-stamp absolute -right-10 -bottom-8 w-28 rotate-[-16deg] text-coral">
            <Stamp id="pre" text={`${t("stamp").toUpperCase()} · 2026 · `} emblem="faro" />
          </div>
        </div>
        <p className="eyebrow text-paper/70">
          {t("serial")} <span data-serial className="font-display text-lg tracking-normal text-sun">0000</span>
        </p>
      </div>
    </div>
  );
}
