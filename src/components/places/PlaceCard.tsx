"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/components/ui/Link";
import { emblems } from "@/components/graphics/icons";
import type { Business } from "@/lib/catalog";

// Ink tone per category so the guide reads like a sheet of mixed stamps
const TONES = [
  "bg-[#f4d9a7] text-[#8a5a12]",
  "bg-[#cfe7e4] text-reef-deep",
  "bg-[#f3c9bb] text-coral-deep",
  "bg-[#dfe1ea] text-ink",
  "bg-[#e6dcc6] text-[#6b5530]",
];
const toneFor = (slug: string) => TONES[[...slug].reduce((n, c) => n + c.charCodeAt(0), 0) % TONES.length];

/**
 * A business as a postage stamp: perforated frame, photo (or an inked
 * illustration of its category until photos arrive) and its main perk.
 */
export function PlaceCard({ place, priority }: { place: Business; priority?: boolean }) {
  const t = useTranslations("guide");
  const Emblem = emblems[place.category.emblem] ?? emblems.faro;
  const [first, ...rest] = place.offers;

  return (
    <Link
      href={{ pathname: "/comercios/[slug]", params: { slug: place.slug } }}
      data-cursor="view"
      className="group block outline-offset-8 transition-transform duration-500 ease-[var(--ease-out-soft)] hover:-translate-y-2 hover:-rotate-1"
    >
      <article className="stamp-edge bg-card drop-shadow-[0_18px_22px_rgb(20_33_61/0.14)]">
        <div className="relative aspect-[4/3] overflow-hidden">
          {place.photos[0] ? (
            <Image
              src={place.photos[0]}
              alt=""
              fill
              sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
              priority={priority}
              className="object-cover transition-transform duration-700 ease-[var(--ease-out-soft)] group-hover:scale-105"
            />
          ) : (
            <div className={`grid h-full place-items-center ${toneFor(place.category.slug)}`}>
              <div aria-hidden="true" className="absolute inset-0 bg-current [mask:url(/graphics/guilloche.svg)_center/140%_no-repeat] opacity-15" />
              <svg viewBox="0 0 60 60" aria-hidden="true" className="relative w-2/5 transition-transform duration-700 ease-[var(--ease-stamp)] group-hover:-rotate-6 group-hover:scale-110">
                <Emblem />
              </svg>
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-full bg-paper/90 px-3 py-1 text-[12px] font-semibold tracking-wide text-ink">
            {place.city.name} · {place.category.name}
          </span>
        </div>

        <div className="grid gap-2 px-3 pt-4 pb-3">
          <h3 className="font-display text-[26px] leading-none">{place.name}</h3>
          {place.tagline && <p className="text-[15px] text-ink-soft">{place.tagline}</p>}
          <div className="mt-2 border-t border-dashed border-ink/25 pt-3">
            {first ? (
              <>
                <p className="eyebrow text-coral-deep">{t("perk")}</p>
                <p className="mt-1 font-semibold leading-snug">
                  {first.title}
                  {first.valueUsd > 0 && <span className="ml-2 font-normal text-muted">{t("value", { value: first.valueUsd })}</span>}
                </p>
                {rest.length > 0 && <p className="mt-1 text-sm text-muted">{t("morePerks", { count: rest.length })}</p>}
              </>
            ) : (
              <p className="text-sm text-muted">{t("noPerk")}</p>
            )}
          </div>
        </div>
      </article>
    </Link>
  );
}
