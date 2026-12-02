import { getTranslations } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { getCatalog, getPublicSettings } from "@/lib/catalog";
import { PlaceCard } from "@/components/places/PlaceCard";
import { Link } from "@/components/ui/Link";
import { Magnetic } from "@/components/motion/Magnetic";
import { PageTransition } from "@/components/motion/PageTransition";
import { PassportCover } from "@/components/graphics/PassportCover";
import { HeroPassport } from "@/components/home/HeroPassport";
import { HowItWorks } from "@/components/home/HowItWorks";
import { Journey, type JourneyStop } from "@/components/home/Journey";
import { Stamp } from "@/components/graphics/Stamp";
import { Guilloche } from "@/components/graphics/Guilloche";
import type { EmblemName } from "@/components/graphics/icons";

export async function generateMetadata() {
  return pageMetadata((await rootLocale()) as Locale, "/");
}


type FaqItem = { q: string; a: string };

const COAST = ["cancun", "puerto-morelos", "playa-del-carmen", "tulum"];
const geoOrder = (slug: string) => (COAST.includes(slug) ? COAST.indexOf(slug) : COAST.length);
const CITY_EMBLEMS: Record<string, EmblemName> = { cancun: "ola", "puerto-morelos": "faro", "playa-del-carmen": "palma", tulum: "piramide" };

export default async function HomePage() {
  const locale = (await rootLocale()) as Locale;
  const [t, catalog, settings] = await Promise.all([getTranslations(), getCatalog(locale), getPublicSettings()]);
  const price = settings.priceMxn;
  const total = catalog.totalValueUsd;
  const zones = catalog.zones ?? t("meta.zonesFallback");
  // "Valid in": the town itself while there is only one, else how many
  const validIn =
    catalog.cities.length === 0
      ? t("hero.data.zoneValue")
      : catalog.cities.length === 1
        ? catalog.cities[0].name
        : t("hero.data.validCount", { count: catalog.cities.length });
  // Places with a perk first, then the rest; a handful is enough here
  const featured = [...catalog.businesses].sort((a, b) => b.offers.length - a.offers.length).slice(0, 6);

  // The journey follows the coast north → south; towns added later go last
  const stops: JourneyStop[] = [...catalog.allCities]
    .sort((a, b) => geoOrder(a.slug) - geoOrder(b.slug))
    .map((city) => ({
      slug: city.slug,
      name: city.name,
      emblem: CITY_EMBLEMS[city.slug] ?? "brujula",
      restaurants: catalog.businesses
        .filter((b) => b.city.slug === city.slug)
        .map((b) => ({ slug: b.slug, name: b.name, perks: b.offers.length })),
    }));

  return (
    <PageTransition>
      {/* ------------------------------------------------------------ Hero */}
      <section className="relative overflow-x-clip pt-[calc(var(--header-h)+40px)] pb-20 lg:pt-[calc(var(--header-h)+64px)] lg:pb-28">
        {/* Decorative only: hidden on phones so it never becomes the LCP element */}
        <Guilloche className="pointer-events-none absolute -left-40 top-24 hidden w-[640px] text-reef opacity-[0.12] md:block" />

        <div className="wrap relative grid gap-12 lg:grid-cols-[170px_1fr_minmax(300px,380px)] lg:gap-14">
          {/* Passport "data page" */}
          <dl className="order-2 grid grid-cols-2 content-start gap-x-6 gap-y-5 lg:order-none lg:grid-cols-1 lg:border-r lg:border-dashed lg:border-ink/30 lg:pr-6">
            {(
              [
                ["number", "PMV-0001"],
                ["zone", t("hero.data.zoneValue")],
                ["valid", validIn],
                ["expires", t("hero.data.expiresValue")],
              ] as const
            ).map(([key, value], i) => (
              <div key={key} data-reveal data-reveal-delay={0.5 + i * 0.08}>
                <dt className="eyebrow text-muted">{t(`hero.data.${key}`)}</dt>
                <dd className="mt-1 font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="order-1 lg:order-none">
            <p data-reveal className="eyebrow text-coral-deep">{t("hero.kicker")}</p>
            <h1 data-split data-split-lcp className="mt-5 mb-7 font-display text-[clamp(46px,6.1vw,92px)] leading-[0.94] tracking-[-0.01em]">
              {t("hero.titleA")} {t("hero.titleB")} <span className="hl">{t("hero.titleHighlight")}</span>
            </h1>
            <p data-reveal data-reveal-delay="0.3" className="max-w-[34em] text-lg text-ink-soft">
              {t("hero.lead", { price, total, places: catalog.businesses.length, zones })}
            </p>
            <div data-reveal data-reveal-delay="0.45" className="mt-9 flex flex-wrap items-center gap-6">
              <Magnetic>
                <Link href="/comprar" className="ticket" data-cursor-label={t("cursor.stamp")}>
                  {t("hero.cta")} <span className="ticket-stub">{t("hero.price", { price })}</span>
                </Link>
              </Magnetic>
              <Link href="/comercios" data-cursor="view" className="font-semibold underline decoration-sun decoration-[3px] underline-offset-[6px] hover:decoration-coral">
                {t("hero.secondary")} →
              </Link>
            </div>
          </div>

          <div className="relative order-3 mx-auto w-full max-w-[250px] sm:max-w-[300px] lg:order-none lg:mt-6 lg:max-w-[340px]">
            {/* Not JS-revealed: the passport is the LCP, so it must paint immediately */}
            <div data-speed="0.5" className="pointer-events-none absolute -top-12 -left-16 z-10 hidden w-32 -rotate-12 text-coral opacity-85 mix-blend-multiply lg:block">
              <Stamp id="hero-pm" text="PUERTO MORELOS · RIVIERA MAYA · " emblem="faro" />
            </div>
            <HeroPassport>
              <PassportCover className="w-full drop-shadow-[0_40px_50px_rgba(20,33,61,0.35)]" title={t("hero.passportAlt")} />
            </HeroPassport>
            <div data-speed="-0.4" className="pointer-events-none absolute -bottom-10 -left-12 w-32 rotate-[14deg] text-reef opacity-85 mix-blend-multiply">
              <Stamp id="hero-mar" text="MAR CARIBE" emblem="ola" shape="square" />
            </div>
          </div>
        </div>
      </section>

      <div className="perforation" />

      <HowItWorks />

      <Journey stops={stops} zones={catalog.zones} />

      {/* --------------------------------------------------------- Featured */}
      {featured.length > 0 && (
        <section className="cv-phone wrap pb-24">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p data-reveal className="eyebrow text-coral-deep">{t("featured.kicker")}</p>
              <h2 data-split className="mt-3 max-w-2xl font-display text-[clamp(32px,4vw,56px)] leading-[1.02]">{t("featured.title")}</h2>
            </div>
            <Link href="/comercios" className="font-semibold underline decoration-sun decoration-[3px] underline-offset-[6px] hover:decoration-coral">
              {t("featured.all")} →
            </Link>
          </div>
          <ul className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((place, i) => (
              <li key={place.id} data-reveal className={i % 3 === 1 ? "lg:translate-y-10" : ""}>
                <PlaceCard place={place} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ----------------------------------------------------------- Number */}
      <section className="cv-phone relative overflow-hidden border-y border-dashed border-ink/30 py-20 lg:py-28">
        <Guilloche className="pointer-events-none absolute left-1/2 top-1/2 w-[760px] -translate-x-1/2 -translate-y-1/2 text-sun opacity-25" />
        <div className="wrap relative grid gap-6 text-center">
          <p data-reveal className="eyebrow text-coral-deep">{t("number.kicker")}</p>
          {total > 0 ? (
            <>
              <p data-reveal className="font-display text-[clamp(88px,18vw,260px)] leading-[0.85] tracking-[-0.03em]">
                <span className="align-top text-[0.32em] tracking-normal">USD </span>
                <span data-count={total}>{total}</span>
              </p>
              <p data-reveal className="mx-auto max-w-xl text-xl text-ink-soft">
                {t("number.text", { count: catalog.businesses.filter((b) => b.offers.length).length, price })}
              </p>
            </>
          ) : (
            <p data-reveal className="mx-auto max-w-2xl font-display text-[clamp(28px,3vw,40px)] leading-snug">{t("number.soon")}</p>
          )}
        </div>
      </section>

      {/* -------------------------------------------------------------- FAQ */}
      <section className="cv-phone wrap grid gap-10 py-20 lg:grid-cols-[1fr_1.6fr] lg:py-28">
        <h2 data-split className="font-display text-[clamp(38px,4.4vw,56px)] leading-none">{t("faq.title")}</h2>
        <div className="border-t border-ink/20">
          {(t.raw("faq.items") as FaqItem[]).map((item, i) => (
            <details key={i} data-reveal className="faq-item border-b border-ink/20">
              <summary className="flex cursor-pointer items-center justify-between gap-6 py-6 text-left text-lg font-semibold">
                {item.q}
                <svg viewBox="0 0 24 24" aria-hidden="true" className="faq-icon h-6 w-6 shrink-0">
                  <path d="M12 4v16M4 12h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </summary>
              <p className="max-w-2xl pb-6 text-ink-soft">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------- Join band */}
      <section data-theme="dark" className="cv-phone relative overflow-hidden bg-ink py-20 text-paper lg:py-28">
        <Guilloche className="pointer-events-none absolute -right-32 -top-32 w-[560px] text-sun opacity-[0.08]" />
        <div className="wrap relative grid items-end gap-10 lg:grid-cols-[1.4fr_1fr]">
          <h2 data-split className="font-display text-[clamp(38px,5.4vw,72px)] leading-[0.98]">
            {t("joinBand.title")} <span className="text-sun">{t("joinBand.titleAccent")}</span>
          </h2>
          <div data-reveal>
            <ul className="mb-8 grid gap-3">
              {(["exclusive", "reach", "choose"] as const).map((p) => (
                <li key={p} className="relative pl-8 before:absolute before:left-0 before:top-1.5 before:h-4 before:w-4 before:rounded-full before:border-[1.5px] before:border-sun before:bg-[radial-gradient(var(--color-sun)_35%,transparent_40%)]">
                  {t(`joinBand.points.${p}`)}
                </li>
              ))}
            </ul>
            <Magnetic>
              <Link href="/sumate" data-cursor-label={t("cursor.free")} className="ticket !bg-sun !text-ink hover:!bg-paper">
                {t("joinBand.cta")}
              </Link>
            </Magnetic>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
