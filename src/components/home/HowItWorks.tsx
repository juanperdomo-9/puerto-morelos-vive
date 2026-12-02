"use client";

import { useId, useRef } from "react";
import { useTranslations } from "next-intl";
import { gsap, useGSAP } from "@/lib/gsap";
import { Stamp } from "@/components/graphics/Stamp";
import { PassportCover } from "@/components/graphics/PassportCover";
import { Faro } from "@/components/graphics/icons";

const STEPS = ["one", "two", "three"] as const;

// SVG ids must be unique: each scene renders twice (mobile list + desktop stage)
const useSvgId = (prefix: string) => `${prefix}-${useId().replace(/[^a-z0-9]/gi, "")}`;

/* ------------------------------------------------------------------ 01 */

/** The passport arrives by "air mail" (WhatsApp) and slides out of the envelope */
function SceneMail() {
  const t = useTranslations("how.scene");
  const postmark = useSvgId("how-postmark");
  return (
    <div className="relative mx-auto h-[360px] w-full max-w-[420px]">
      {/* Back of the envelope with its flap open */}
      <div className="absolute inset-x-0 bottom-0 h-[210px] rounded-[10px] bg-[#e6dcc6]" />
      <div className="absolute inset-x-0 bottom-[150px] h-[120px] bg-[#ddd1b7] [clip-path:polygon(0_100%,50%_0,100%_100%)]" />

      {/* The passport, sliding up out of the pocket */}
      <div data-mail-passport className="absolute left-1/2 top-[40px] w-[150px] -translate-x-1/2 -rotate-3">
        <PassportCover className="w-full drop-shadow-[0_16px_20px_rgb(20_33_61/0.35)]" title="" />
      </div>

      {/* Front pocket: air-mail border, address, postage and postmark */}
      <div className="absolute inset-x-0 bottom-0 h-[150px] rounded-b-[10px] bg-[repeating-linear-gradient(135deg,var(--color-coral)_0_14px,var(--color-paper)_14px_22px,var(--color-reef)_22px_36px,var(--color-paper)_36px_44px)] p-[7px] shadow-[0_24px_40px_-24px_rgb(20_33_61/0.5)]">
        <div className="relative h-full rounded-[4px] bg-card px-5 py-4">
          <p className="eyebrow text-[11px] text-coral-deep">{t("airmail")}</p>
          <p className="mt-3 font-display text-2xl leading-tight">{t("to")}</p>
          <p className="text-sm text-muted">{t("address")}</p>
          <div className="stamp-edge absolute right-4 top-3 w-14 rotate-3 bg-sun">
            <svg viewBox="0 0 60 60" className="text-ink" aria-hidden="true">
              <Faro x={8} y={6} size={44} />
            </svg>
          </div>
          <div className="absolute right-12 top-8 w-20 -rotate-12 text-ink/60 mix-blend-multiply">
            <Stamp id={postmark} text="RIVIERA MAYA · 2026 · " emblem="ola" />
          </div>
        </div>
      </div>

      {/* WhatsApp delivery notice */}
      <div data-scene-in className="absolute -right-2 top-4 flex items-center gap-2 rounded-full bg-[#dcf8c6] px-3 py-1.5 text-[13px] font-semibold text-[#1f4e2c] shadow-md">
        {t("delivered")}
        <span className="text-[11px] font-normal text-[#1f4e2c]/80">{t("time")} ✓✓</span>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------- 02 and 03 */

/** Open passport on the restaurant table (data page + visa slots) beside the bill */
function SceneTable({ stamped }: { stamped?: boolean }) {
  const t = useTranslations("how.scene");
  const ink = useSvgId("how-ink");
  const perks = ["perk1", "perk2", "perk3"] as const;

  return (
    <div className="relative mx-auto h-[380px] w-full max-w-[460px] pt-8">
      {/* Passport spread */}
      <div className="relative flex h-[270px] -rotate-2 gap-[2px] rounded-[14px] bg-ink p-2 shadow-[0_30px_50px_-28px_rgb(20_33_61/0.6)]">
        <div className="relative w-1/2 overflow-hidden rounded-l-[8px] bg-paper p-4">
          <div aria-hidden="true" className="absolute -bottom-10 -left-10 h-40 w-40 bg-reef [mask:url(/graphics/guilloche.svg)_center/contain_no-repeat] opacity-20" />
          <p className="eyebrow text-[10px] text-muted">{t("passportNo")}</p>
          <p className="mt-2 font-display text-[26px] leading-none">{t("hello")}</p>
          <p className="mt-2 text-[12px] font-semibold text-coral-deep">{t("perks", { count: stamped ? 2 : 3 })}</p>
          <div className="mt-5 grid gap-1.5" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} className="h-px w-full bg-ink/15" />
            ))}
          </div>
        </div>
        <div className="relative w-1/2 rounded-r-[8px] bg-paper p-3">
          {/* Book crease */}
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-ink/15 to-transparent" />
          <ul className="relative grid gap-2">
            {perks.map((k, i) => {
              const used = stamped && i === 0;
              return (
                <li
                  key={k}
                  data-scene-in
                  className={`relative flex min-h-[66px] items-center justify-between gap-2 rounded-md border-[1.5px] border-dashed px-2.5 py-2 text-[12px] font-semibold leading-tight ${
                    i === 0 ? "border-ink/60 bg-sun/25" : "border-ink/25"
                  } ${used ? "text-ink-soft" : ""}`}
                >
                  <span>
                    {t(k)}
                    {used && <span className="mt-1 block text-[10px] font-medium text-reef-deep">{t("stamped")}</span>}
                  </span>
                  <span className="relative h-9 w-9 shrink-0 rounded-full border border-dashed border-ink/35">
                    {used && (
                      <span data-scene-stamp className="absolute -inset-4 rotate-[-14deg] text-coral mix-blend-multiply">
                        <Stamp id={ink} text="SELLADO · STAMPED · " emblem="faro" />
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>

          {/* Rubber stamp that comes down on the first visa */}
          {stamped && (
            <div data-rubber aria-hidden="true" className="absolute -top-24 right-3 w-14 opacity-0">
              <svg viewBox="0 0 56 96">
                <defs>
                  <linearGradient id={`${ink}-wood`} x1="0" x2="1">
                    <stop offset="0" stopColor="#8a5a2b" />
                    <stop offset="0.5" stopColor="#c08a52" />
                    <stop offset="1" stopColor="#7a4d22" />
                  </linearGradient>
                </defs>
                <ellipse cx="28" cy="14" rx="16" ry="13" fill={`url(#${ink}-wood)`} />
                <rect x="21" y="24" width="14" height="40" rx="5" fill={`url(#${ink}-wood)`} />
                <rect x="4" y="62" width="48" height="16" rx="3" fill="#3a2a1c" />
                <rect x="6" y="78" width="44" height="8" rx="2" fill="#e0573a" />
              </svg>
            </div>
          )}
        </div>
      </div>

      {/* The bill, with a torn edge */}
      <div
        data-scene-in
        className="absolute -bottom-2 right-0 w-[170px] rotate-[7deg] bg-white px-3 pb-5 pt-3 text-[11px] text-ink shadow-[0_18px_30px_-18px_rgb(20_33_61/0.5)] [mask:conic-gradient(from_-45deg_at_bottom,#0000,#000_1deg_89deg,#0000_90deg)_50%/10px_100%]"
      >
        <p className="font-display text-[15px]">{t("receiptPlace")}</p>
        <p className="text-muted">{t("receiptTable")}</p>
        <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 border-t border-dashed border-ink/25 pt-2 tabular-nums">
          <dt>{t("receiptItem1")}</dt>
          <dd>$420</dd>
          <dt>{t("receiptItem2")}</dt>
          <dd>$260</dd>
          <dt>{t("receiptItem3")}</dt>
          <dd className={stamped ? "text-muted line-through" : ""}>$120</dd>
          {stamped && (
            <>
              <dt data-scene-perk className="font-semibold text-reef-deep">{t("receiptPerk")}</dt>
              <dd data-scene-perk className="font-semibold text-reef-deep">−$120</dd>
            </>
          )}
          <dt className="mt-1 border-t border-ink/20 pt-1 font-semibold">{t("receiptTotal")}</dt>
          <dd className="mt-1 border-t border-ink/20 pt-1 font-semibold">{stamped ? "$680" : "$800"}</dd>
        </dl>
      </div>
    </div>
  );
}

const SceneShow = () => <SceneTable />;
const SceneStamp = () => <SceneTable stamped />;

const SCENES = [SceneMail, SceneShow, SceneStamp];

/**
 * "How it works". On large screens the section pins and the three steps
 * play as little scenes (envelope, table, stamp) while you scroll;
 * elsewhere (and with reduced motion) each step shows its scene below it.
 */
export function HowItWorks() {
  const t = useTranslations("how");
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const scenes = gsap.utils.toArray<HTMLElement>("[data-stage-scene]");
        const texts = gsap.utils.toArray<HTMLElement>("[data-stage-text]");
        const bar = root.current!.querySelector("[data-stage-progress]");
        gsap.set(scenes.slice(1), { yPercent: 110, rotate: 6, autoAlpha: 0 });
        gsap.set(texts.slice(1), { autoAlpha: 0.25 });

        const tl = gsap.timeline({
          defaults: { ease: "power3.inOut" },
          scrollTrigger: { trigger: root.current, start: "top top", end: "+=220%", pin: true, scrub: 0.8 },
        });
        tl.fromTo(bar, { scaleY: 0 }, { scaleY: 1, ease: "none", duration: 3 }, 0)
          // Step 1: the passport slides out of the envelope, then the notice pops
          .from(scenes[0].querySelector("[data-mail-passport]"), { yPercent: 70, duration: 0.6, ease: "power2.out" }, 0)
          .from(scenes[0].querySelectorAll("[data-scene-in]"), { y: 20, scale: 0.8, autoAlpha: 0, duration: 0.3, ease: "back.out(2)" }, 0.45);

        scenes.forEach((scene, i) => {
          if (i === 0) return;
          tl.to(scenes[i - 1], { yPercent: -110, rotate: -6, autoAlpha: 0, duration: 0.5 }, i)
            .to(scene, { yPercent: 0, rotate: 0, autoAlpha: 1, duration: 0.5 }, i)
            .from(scene.querySelectorAll("[data-scene-in]"), { y: 24, autoAlpha: 0, stagger: 0.08, duration: 0.3 }, i + 0.3)
            .to(texts[i - 1], { autoAlpha: 0.25, duration: 0.3 }, i)
            .to(texts[i], { autoAlpha: 1, duration: 0.3 }, i);
        });

        // Step 3: the rubber stamp presses the first visa, then lifts away
        const last = scenes[scenes.length - 1];
        const rubber = last.querySelector("[data-rubber]");
        tl.fromTo(rubber, { y: -90, autoAlpha: 0 }, { y: 70, autoAlpha: 1, duration: 0.3, ease: "power2.in" }, 2.35)
          .to(rubber, { y: -110, autoAlpha: 0, duration: 0.35, ease: "power2.out" }, 2.68)
          .from(last.querySelector("[data-scene-stamp]"), { scale: 1.8, autoAlpha: 0, duration: 0.2, ease: "back.out(2)" }, 2.64)
          .from(last.querySelectorAll("[data-scene-perk]"), { x: -10, autoAlpha: 0, duration: 0.2 }, 2.75);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="como-funciona" className="cv-phone relative scroll-mt-24 overflow-hidden motion-safe:lg:h-svh">
      <div className="wrap grid h-full gap-12 py-20 motion-safe:lg:grid-cols-[1fr_minmax(400px,500px)] motion-safe:lg:items-center motion-safe:lg:py-0">
        <div>
          <h2 data-split className="mb-10 font-display text-[clamp(38px,4.4vw,64px)] leading-none">{t("title")}</h2>
          <ol className="relative grid gap-8 motion-safe:lg:pl-8">
            {/* Scroll progress line (desktop) */}
            <span aria-hidden="true" className="absolute left-0 top-2 hidden h-[calc(100%-1rem)] w-[3px] bg-ink/10 motion-safe:lg:block">
              <span data-stage-progress className="block h-full w-full origin-top bg-coral" />
            </span>
            {STEPS.map((step, i) => {
              const Scene = SCENES[i];
              return (
                <li key={step} data-stage-text className="grid gap-6">
                  <div>
                    <p aria-hidden="true" className="font-display text-[56px] leading-none text-sun [-webkit-text-stroke:1px_var(--color-ink)]">
                      {String(i + 1).padStart(2, "0")}
                    </p>
                    <h3 className="mt-2 text-xl font-semibold">{t(`steps.${step}.title`)}</h3>
                    <p className="mt-1 max-w-md text-ink-soft">{t(`steps.${step}.text`)}</p>
                  </div>
                  {/* Small screens: the scene sits right under its step */}
                  <div className="motion-safe:lg:hidden" aria-hidden="true">
                    <Scene />
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Large screens: one stage where the scenes replace each other */}
        <div data-stage aria-hidden="true" className="relative hidden h-[560px] motion-safe:lg:block">
          {SCENES.map((Scene, i) => (
            <div key={i} data-stage-scene className="absolute inset-0 grid place-items-center">
              <Scene />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
