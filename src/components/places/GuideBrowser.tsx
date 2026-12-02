"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Flip } from "gsap/Flip";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import type { Business, Category, Place } from "@/lib/catalog";
import { Stamp } from "@/components/graphics/Stamp";
import { PlaceCard } from "./PlaceCard";

gsap.registerPlugin(Flip);

// Slight, deterministic tilt and offset so the grid feels hand-laid
const LAYOUT = ["lg:rotate-[-1.2deg]", "lg:translate-y-10 lg:rotate-[0.8deg]", "lg:rotate-[-0.4deg]", "lg:-translate-y-4 lg:rotate-[1deg]", "lg:translate-y-6 lg:rotate-[-0.8deg]"];

/**
 * Filterable sheet of stamps. Changing a filter re-lays the grid with a
 * FLIP animation: cards that stay slide to their new spot, the rest fade.
 */
export function GuideBrowser({ places, cities, categories }: { places: Business[]; cities: Place[]; categories: Category[] }) {
  const t = useTranslations("guide");
  const [city, setCity] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const grid = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  const visible = places.filter((p) => (!city || p.city.slug === city) && (!category || p.category.slug === category));

  // Record positions before React updates the DOM, animate after
  const change = (apply: () => void) => {
    if (grid.current && !prefersReducedMotion()) flipState.current = Flip.getState(grid.current.children);
    apply();
  };

  useLayoutEffect(() => {
    if (!flipState.current) return;
    Flip.from(flipState.current, {
      duration: 0.7,
      ease: "expo.out",
      stagger: 0.03,
      absolute: true,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.9, y: 30 }, { opacity: 1, scale: 1, y: 0, duration: 0.6, ease: "back.out(1.6)" }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.9, duration: 0.3 }),
    });
    flipState.current = null;
  }, [city, category]);

  return (
    <>
      <div className="mb-12 grid gap-5 border-y border-dashed border-ink/30 py-6 lg:grid-cols-[1fr_1fr_auto] lg:items-center">
        <Chips label={t("filterCity")} all={t("allCities")} options={cities} value={city} onChange={(v) => change(() => setCity(v))} />
        <Chips label={t("filterCategory")} all={t("all")} options={categories} value={category} onChange={(v) => change(() => setCategory(v))} />
        <p role="status" className="font-display text-2xl lg:text-right">
          {t("count", { count: visible.length })}
        </p>
      </div>

      {visible.length === 0 ? (
        <div className="grid justify-items-center gap-6 py-16 text-center">
          <div className="w-40 -rotate-12 text-coral">
            <Stamp id="guide-soon" text={`${t("soonStamp").toUpperCase()} · `} emblem="faro" shape="double" />
          </div>
          <p className="max-w-md text-lg text-ink-soft">{t("empty")}</p>
        </div>
      ) : (
        <ul ref={grid} className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 lg:pb-10">
          {visible.map((place, i) => (
            <li key={place.id} data-flip-id={place.id} className={LAYOUT[i % LAYOUT.length]}>
              <PlaceCard place={place} priority={i < 3} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Chips({
  label,
  all,
  options,
  value,
  onChange,
}: {
  label: string;
  all: string;
  options: Place[];
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  const chip =
    "rounded-full border-[1.5px] border-ink px-4 py-1.5 text-[14px] font-semibold transition-[background-color,color,rotate] duration-300 hover:-rotate-2 aria-pressed:bg-ink aria-pressed:text-paper";
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="eyebrow mr-2 text-muted">{label}</span>
      <button type="button" aria-pressed={value === null} onClick={() => onChange(null)} className={chip}>
        {all}
      </button>
      {options.map((o) => (
        <button key={o.slug} type="button" aria-pressed={value === o.slug} onClick={() => onChange(o.slug)} className={chip}>
          {o.name}
        </button>
      ))}
    </div>
  );
}
