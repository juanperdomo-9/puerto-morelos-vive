"use client";

import { useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { Link } from "@/components/ui/Link";
import { Stamp } from "@/components/graphics/Stamp";
import type { EmblemName } from "@/components/graphics/icons";

gsap.registerPlugin(MotionPathPlugin);

export type JourneyStop = {
  slug: string;
  name: string;
  emblem: EmblemName;
  restaurants: { slug: string; name: string; perks: number }[];
};

const INKS = ["text-reef", "text-coral", "text-ink", "text-[#b8861b]", "text-reef-deep"];
const SHAPES = ["square", "circle", "diamond", "double"] as const;
const STORAGE = "pmv-journey";

type Mark = { id: number; x: number; y: number; rot: number; ink: string };

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const readStamps = () => {
  try {
    return sessionStorage.getItem(STORAGE) ?? "[]";
  } catch {
    return "[]";
  }
};
const writeStamps = (list: string[]) => {
  try {
    sessionStorage.setItem(STORAGE, JSON.stringify(list));
  } catch {}
  listeners.forEach((fn) => fn());
};
const parseStamps = (json: string): string[] => {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};

/**
 * "The passport's journey": the main wow moment. Desktop pins the section
 * and travels sideways along the coast while the route draws itself and a
 * passport sails along it. Every town stamp can be stamped ("Stamp the
 * site"); clicking the paper leaves ink; stamping all towns unlocks a note.
 */
export function Journey({ stops, zones }: { stops: JourneyStop[]; zones: string | null }) {
  const t = useTranslations("journey");
  const tc = useTranslations("cursor");
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  // This session's stamps live in sessionStorage (read without hydration mismatch)
  const raw = useSyncExternalStore(subscribe, readStamps, () => "[]");
  const stamped = useMemo(() => parseStamps(raw).filter((s) => stops.some((st) => st.slug === s)), [raw, stops]);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [unlockOpen, setUnlockOpen] = useState(false);

  const stamp = (slug: string, el: HTMLElement) => {
    if (stamped.includes(slug)) return;
    const next = [...stamped, slug];
    writeStamps(next);
    gsap.fromTo(el, { scale: 1.9, rotate: -30 }, { scale: 1, rotate: 0, duration: 0.5, ease: "back.out(2.4)" });
    if (next.length === stops.length) setTimeout(() => setUnlockOpen(true), 500);
  };

  // Clicking the paper (not a control) leaves a little ink stamp
  const ink = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as Element).closest("a, button")) return;
    const box = e.currentTarget.getBoundingClientRect();
    setMarks((m) => [
      ...m.slice(-11),
      { id: Date.now(), x: e.clientX - box.left, y: e.clientY - box.top, rot: Math.random() * 40 - 20, ink: INKS[m.length % INKS.length] },
    ]);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const tr = track.current!;
        const svg = tr.querySelector<SVGSVGElement>("[data-route-svg]")!;
        const route = tr.querySelector<SVGPathElement>("[data-route]")!;
        const guide = tr.querySelector<SVGPathElement>("[data-route-guide]")!;
        const distance = () => tr.scrollWidth - innerWidth;

        // Build the coast in real pixels so it passes under every stop
        // (a stretched viewBox would distort the ink-drawing dash)
        let len = 0;
        const build = () => {
          const w = tr.scrollWidth;
          const h = svg.clientHeight;
          svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
          const xs = [0, ...gsap.utils.toArray<HTMLElement>("[data-stop]").map((s) => s.offsetLeft + s.offsetWidth * 0.3), w];
          const pts = xs.map((x, i) => [x, h * (i % 2 ? 0.25 : 0.7)] as const);
          let d = `M${pts[0][0]} ${pts[0][1]}`;
          for (let i = 1; i < pts.length; i++) {
            const [x0, y0] = pts[i - 1];
            const [x1, y1] = pts[i];
            const mx = (x0 + x1) / 2;
            d += ` C${mx} ${y0} ${mx} ${y1} ${x1} ${y1}`;
          }
          route.setAttribute("d", d);
          guide.setAttribute("d", d);
          len = route.getTotalLength();
        };
        build();
        // Rebuild on resize (ScrollTrigger refreshes before re-measuring)
        ScrollTrigger.addEventListener("refreshInit", build);

        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 1,
            invalidateOnRefresh: true,
          },
        });
        tl.to(tr, { x: () => -distance(), duration: 1 }, 0)
          .fromTo(route, { strokeDasharray: () => len, strokeDashoffset: () => len }, { strokeDashoffset: 0, duration: 1 }, 0)
          .to("[data-traveler]", { motionPath: { path: route, align: route, alignOrigin: [0.5, 0.5], autoRotate: true }, duration: 1 }, 0);

        // Each stop's restaurants fan out as the route reaches it
        gsap.utils.toArray<HTMLElement>("[data-stop]").forEach((stop) => {
          gsap.from(stop.querySelectorAll("[data-fan]"), {
            y: 60,
            rotate: (i) => (i % 2 ? 14 : -14),
            autoAlpha: 0,
            stagger: 0.08,
            duration: 0.6,
            ease: "back.out(1.6)",
            scrollTrigger: { trigger: stop, containerAnimation: tl, start: "left 65%" },
          });
        });
        return () => ScrollTrigger.removeEventListener("refreshInit", build);
      });

      // Phones and tablets: a vertical route that draws as you scroll
      mm.add("(max-width: 1023px) and (prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-vroute]",
          { scaleY: 0 },
          { scaleY: 1, ease: "none", scrollTrigger: { trigger: track.current, start: "top 70%", end: "bottom 70%", scrub: true } },
        );
      });
      ScrollTrigger.refresh();
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} aria-labelledby="journey-title" className="cv-phone relative overflow-hidden bg-paper motion-safe:lg:h-svh">
      <div
        ref={track}
        onClick={ink}
        data-cursor-label={tc("stampHere")}
        className="relative flex flex-col gap-16 px-4 py-20 motion-safe:lg:h-full motion-safe:lg:w-max motion-safe:lg:flex-row motion-safe:lg:items-center motion-safe:lg:gap-0 motion-safe:lg:px-0 motion-safe:lg:py-0"
      >
        {/* Desktop route along the coast: dashed guide + inked path + sailing passport */}
        <svg data-route-svg aria-hidden="true" className="pointer-events-none absolute left-0 top-[58%] hidden h-[26vh] w-full overflow-visible motion-safe:lg:block">
          <path data-route-guide fill="none" stroke="currentColor" className="text-ink/20" strokeWidth="2" strokeDasharray="2 9" strokeLinecap="round" />
          <path data-route fill="none" stroke="currentColor" className="text-coral" strokeWidth="3" strokeLinecap="round" />
        </svg>
        <div data-traveler aria-hidden="true" className="pointer-events-none absolute left-0 top-0 hidden h-7 w-10 rounded-[3px] bg-ink shadow-[0_8px_16px_-6px_rgb(20_33_61/0.6)] motion-safe:lg:grid motion-safe:lg:place-items-center">
          <span className="h-3.5 w-3.5 rounded-full border border-sun/80" />
        </div>
        {/* Sea below the coast */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[24%] bg-[repeating-linear-gradient(170deg,rgb(30_154_160/0.10)_0_2px,transparent_2px_14px)] motion-safe:lg:block" />

        <header className="relative max-w-xl motion-safe:lg:w-[44vw] motion-safe:lg:max-w-none motion-safe:lg:shrink-0 motion-safe:lg:pl-[max(40px,calc((100vw-1280px)/2+40px))] motion-safe:lg:pr-16">
          <p className="eyebrow text-coral-deep">{t("kicker")}</p>
          <h2 id="journey-title" className="mt-4 font-display text-[clamp(40px,5vw,76px)] leading-[0.95]">{t("title")}</h2>
          <p className="mt-6 max-w-md text-lg text-ink-soft">
            {stops.every((s) => s.restaurants.length > 0) ? t("intro") : zones ? t("introSoon", { zones }) : t("introNone")}
          </p>
          <p className="mt-6 text-sm text-muted">
            {t("hint")} · <span aria-live="polite">{t("progress", { count: stamped.length, total: stops.length })}</span>
          </p>
        </header>

        {/* Stops; on desktop the wrapper dissolves so they line up along the track */}
        <div className="relative flex flex-col gap-16 motion-safe:lg:contents">
          {/* Vertical route for small screens: from the first stamp to the last, whatever the intro's length */}
          <span aria-hidden="true" data-vroute className="absolute left-[18px] top-10 bottom-10 w-[3px] origin-top bg-coral motion-safe:lg:hidden" />
          {stops.map((stop, i) => {
            const done = stamped.includes(stop.slug);
            return (
              <article key={stop.slug} data-stop className="relative grid gap-6 pl-16 motion-safe:lg:h-full motion-safe:lg:w-[62vw] motion-safe:lg:shrink-0 motion-safe:lg:place-content-center motion-safe:lg:pl-0 motion-safe:lg:max-w-[760px] motion-safe:lg:px-10">
                {/* Giant outlined town name, like a map label */}
                <span aria-hidden="true" className="pointer-events-none absolute left-6 top-[9vh] hidden whitespace-nowrap font-display text-[13vw] leading-none text-transparent [-webkit-text-stroke:1.5px_rgb(20_33_61/0.09)] motion-safe:lg:block">
                  {stop.name}
                </span>
                <div className="flex items-center gap-6">
                  {/* The stamp art sits under a text-less button, so the button's
                      accessible name is just "Stamp <town>" */}
                  <div
                    className={`group relative -ml-16 w-24 shrink-0 transition-colors duration-500 motion-safe:lg:ml-0 motion-safe:lg:w-44 ${done ? INKS[i % INKS.length] : "text-ink/25 hover:text-ink/50"}`}
                    style={{ rotate: `${[-8, 6, -4, 9][i % 4]}deg` }}
                  >
                    <Stamp id={`journey-${stop.slug}`} text={`${stop.name.toUpperCase()} · `} emblem={stop.emblem} shape={SHAPES[i % SHAPES.length]} />
                    <button
                      type="button"
                      onClick={(e) => stamp(stop.slug, e.currentTarget.parentElement!)}
                      aria-pressed={done}
                      aria-label={done ? t("stamped", { city: stop.name }) : t("stampIt", { city: stop.name })}
                      className="absolute inset-0 rounded-full"
                    />
                  </div>
                  <div>
                    <p className="eyebrow text-muted">{String(i + 1).padStart(2, "0")}</p>
                    <h3 className="font-display text-[clamp(32px,3.4vw,52px)] leading-none">{stop.name}</h3>
                    <p className="mt-1 text-sm text-muted">{t("places", { count: stop.restaurants.length })}</p>
                  </div>
                </div>

                {stop.restaurants.length > 0 && (
                  <ul className="flex flex-wrap gap-3 motion-safe:lg:max-w-[520px]">
                    {stop.restaurants.slice(0, 5).map((r, j) => (
                      <li key={r.slug} data-fan style={{ rotate: `${[-3, 2, -1.5, 3, -2][j % 5]}deg` }}>
                        <Link
                          href={{ pathname: "/comercios/[slug]", params: { slug: r.slug } }}
                          data-cursor="view"
                          className="stamp-edge block bg-card text-ink transition-transform duration-300 hover:-translate-y-1 hover:rotate-0"
                        >
                          <span className="block px-3 py-2 text-[15px] font-semibold">{r.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>

        <div aria-hidden="true" className="hidden motion-safe:lg:block motion-safe:lg:w-[18vw] motion-safe:lg:shrink-0" />

        {/* Ink left on the paper by clicks */}
        {marks.map((m) => (
          <div
            key={m.id}
            aria-hidden="true"
            className={`journey-mark pointer-events-none absolute w-16 mix-blend-multiply ${m.ink}`}
            style={{ left: m.x - 32, top: m.y - 32, rotate: `${m.rot}deg` }}
          >
            <Stamp id={`mark-${m.id}`} text="PUERTO MORELOS VIVE! · " emblem="faro" />
          </div>
        ))}
      </div>

      {unlockOpen && (
        <div role="status" className="journey-unlock fixed inset-x-4 bottom-6 z-[90] mx-auto max-w-md rounded-2xl bg-ink p-6 text-paper shadow-2xl">
          <p className="font-display text-3xl text-sun">{t("unlockTitle")}</p>
          <p className="mt-2 text-paper/85">{t("unlockText")}</p>
          <div className="mt-5 flex items-center gap-5">
            <Link href="/comprar" className="ticket !bg-sun !text-ink">{t("unlockCta")}</Link>
            <button type="button" onClick={() => setUnlockOpen(false)} className="text-sm underline underline-offset-4">
              {t("close")}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
