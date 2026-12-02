import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import type { Locale } from "@/i18n/routing";
import { localizedPath, pageMetadata } from "@/lib/seo";
import { getBusinessBySlug, getCatalog } from "@/lib/catalog";
import { site } from "@/config/site";
import { Link } from "@/components/ui/Link";
import { Magnetic } from "@/components/motion/Magnetic";
import { PageTransition } from "@/components/motion/PageTransition";
import { Guilloche } from "@/components/graphics/Guilloche";
import { Stamp } from "@/components/graphics/Stamp";
import { emblems } from "@/components/graphics/icons";
import { PlaceCard } from "@/components/places/PlaceCard";

// Cache Components needs at least one param: fall back to a placeholder that 404s
const NONE = "__none__";

export async function generateStaticParams() {
  const { businesses } = await getCatalog("es");
  return businesses.length ? businesses.map((b) => ({ slug: b.slug })) : [{ slug: NONE }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/comercios/[slug]">) {
  const locale = (await rootLocale()) as Locale;
  const { slug } = await params;
  const place = await getBusinessBySlug(locale, slug);
  if (!place) return {};
  const t = await getTranslations({ locale, namespace: "meta" });
  const perk = place.offers[0]?.title;
  const description =
    place.tagline ||
    (perk
      ? t("placeDescription", { name: place.name, city: place.city.name, perk })
      : t("placeDescriptionNoPerk", { name: place.name, city: place.city.name }));
  return pageMetadata(locale, { pathname: "/comercios/[slug]", params: { slug } }, { raw: { title: place.name, description, image: place.photos[0] } });
}

export default async function PlacePage({ params }: PageProps<"/[locale]/comercios/[slug]">) {
  const locale = (await rootLocale()) as Locale;
  const { slug } = await params;
  const [t, place, catalog] = await Promise.all([getTranslations("place"), getBusinessBySlug(locale, slug), getCatalog(locale)]);
  if (!place) notFound();

  const Emblem = emblems[place.category.emblem] ?? emblems.faro;
  const date = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", { dateStyle: "long", timeZone: "UTC" });
  const sameCity = catalog.businesses.filter((b) => b.id !== place.id && b.city.slug === place.city.slug);
  const more = (sameCity.length ? sameCity : catalog.businesses.filter((b) => b.id !== place.id)).slice(0, 3);
  const instagram = place.instagram && `https://instagram.com/${place.instagram}`;

  // Structured data so search engines understand the place and its offer
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: place.name,
    description: place.tagline || undefined,
    address: place.address || undefined,
    image: place.photos.length ? place.photos : undefined,
    url: site.url + localizedPath({ pathname: "/comercios/[slug]", params: { slug } }, locale),
    sameAs: instagram ? [instagram] : undefined,
    makesOffer: place.offers.map((o) => ({ "@type": "Offer", name: o.title, validThrough: o.validUntil ?? undefined })),
  };

  return (
    <PageTransition>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <article className="relative overflow-x-clip pt-[calc(var(--header-h)+32px)] pb-20">
        <Guilloche className="pointer-events-none absolute -left-52 top-40 hidden md:block w-[600px] text-reef opacity-[0.1]" />
        <div className="wrap relative">
          <Link href="/comercios" className="eyebrow inline-flex items-center gap-2 text-ink/70 hover:text-ink">
            ← {t("back")}
          </Link>

          <header className="mt-8 grid gap-10 lg:grid-cols-[1fr_minmax(320px,440px)] lg:items-end">
            <div>
              <p data-reveal className="eyebrow text-coral-deep">
                {place.city.name} · {place.category.name}
              </p>
              <h1 data-split className="mt-4 font-display text-[clamp(52px,8vw,120px)] leading-[0.9]">{place.name}</h1>
              {place.tagline && (
                <p data-reveal data-reveal-delay="0.2" className="mt-6 max-w-xl text-xl text-ink-soft">{place.tagline}</p>
              )}
            </div>

            {/* Hero visual: first photo, or the category drawn as a big stamp */}
            <div data-reveal className="relative">
              {place.photos[0] ? (
                <div className="stamp-edge rotate-2 bg-card drop-shadow-[0_24px_30px_rgb(20_33_61/0.2)]">
                  <div className="relative aspect-[4/5] overflow-hidden">
                    <Image src={place.photos[0]} alt={t("photoAlt", { name: place.name, n: 1 })} fill priority sizes="(min-width: 1024px) 440px, 90vw" className="object-cover" />
                  </div>
                </div>
              ) : (
                <div className="mx-auto grid aspect-square w-full max-w-[360px] rotate-3 place-items-center text-ink">
                  <Stamp id={`place-${place.slug}`} text={`${place.name.toUpperCase()} · ${place.city.name.toUpperCase()} · `} emblem={place.category.emblem} shape="double" className="w-full" />
                </div>
              )}
            </div>
          </header>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_minmax(320px,440px)] lg:items-start">
            <div className="grid gap-12">
              {place.guide && (
                <section data-reveal>
                  <h2 className="eyebrow mb-4 text-muted">{t("whyGo")}</h2>
                  <div className="max-w-2xl whitespace-pre-line font-display text-[clamp(22px,2.2vw,30px)] leading-snug">{place.guide}</div>
                </section>
              )}

              {(place.address || place.mapsUrl || instagram || place.whatsapp) && (
                <section data-reveal>
                  <h2 className="eyebrow mb-4 text-muted">{t("visit")}</h2>
                  <dl className="grid gap-4 sm:grid-cols-2">
                    {place.address && (
                      <div>
                        <dt className="text-sm text-muted">{t("address")}</dt>
                        <dd className="font-semibold">{place.address}</dd>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-3 sm:col-span-2">
                      {place.mapsUrl && <ExternalPill href={place.mapsUrl}>{t("directions")} ↗</ExternalPill>}
                      {instagram && <ExternalPill href={instagram}>{t("instagram")} @{place.instagram}</ExternalPill>}
                      {place.whatsapp && <ExternalPill href={`https://wa.me/${place.whatsapp}`}>{t("whatsapp")}</ExternalPill>}
                    </div>
                  </dl>
                </section>
              )}

              {place.photos.length > 1 && (
                <ul className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {place.photos.slice(1).map((src, i) => (
                    <li key={src} data-reveal className={`stamp-edge bg-card ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
                      <div className="relative aspect-square overflow-hidden">
                        <Image src={src} alt={t("photoAlt", { name: place.name, n: i + 2 })} fill sizes="(min-width: 768px) 25vw, 45vw" className="object-cover" />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* The perk, as a visa page in the passport */}
            <aside className="lg:sticky lg:top-28">
              <h2 className="eyebrow mb-4 text-muted">{t("perksTitle")}</h2>
              {place.offers.length === 0 ? (
                <p className="rounded-lg border border-dashed border-ink/30 p-6 text-ink-soft">{t("noOffer")}</p>
              ) : (
                <ul className="grid gap-5">
                  {place.offers.map((offer, i) => (
                    <li key={offer.id} data-reveal className="relative overflow-hidden rounded-[18px] border border-ink/15 bg-card p-6 shadow-[0_20px_40px_-26px_rgb(20_33_61/0.5)]">
                      <div aria-hidden="true" className="absolute -right-10 -top-10 h-40 w-40 bg-reef [mask:url(/graphics/guilloche.svg)_center/contain_no-repeat] opacity-15" />
                      <p className="eyebrow flex items-center justify-between text-reef-deep">
                        <span>{t("visa")} · {String(i + 1).padStart(2, "0")}</span>
                        <svg viewBox="0 0 60 60" aria-hidden="true" className="h-8 w-8 text-reef-deep">
                          <Emblem />
                        </svg>
                      </p>
                      <p className="mt-4 font-display text-3xl leading-tight">{offer.title}</p>
                      {offer.terms && <p className="mt-3 text-ink-soft">{offer.terms}</p>}
                      <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-dashed border-ink/25 pt-4 text-sm">
                        {offer.valueUsd > 0 && (
                          <div>
                            <dt className="text-muted">{t("value")}</dt>
                            <dd className="font-display text-2xl">USD {offer.valueUsd}</dd>
                          </div>
                        )}
                        <div>
                          <dt className="sr-only">{t("noEnd")}</dt>
                          <dd className="font-semibold">
                            {offer.validUntil ? t("validUntil", { date: date.format(new Date(offer.validUntil)) }) : t("noEnd")}
                          </dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-5 text-sm text-ink-soft">{t("howToUse")}</p>
              <div className="mt-6">
                <Magnetic>
                  <Link href="/comprar" className="ticket">{t("cta")}</Link>
                </Magnetic>
              </div>
            </aside>
          </div>
        </div>
      </article>

      {more.length > 0 && (
        <section className="wrap border-t border-dashed border-ink/30 py-20">
          <h2 data-split className="mb-12 font-display text-[clamp(32px,3.6vw,48px)]">
            {sameCity.length ? t("more", { city: place.city.name }) : t("moreAll")}
          </h2>
          <ul className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {more.map((b) => (
              <li key={b.id} data-reveal>
                <PlaceCard place={b} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </PageTransition>
  );
}

function ExternalPill({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="rounded-full border-[1.5px] border-ink px-4 py-2 text-[14px] font-semibold transition-colors hover:bg-ink hover:text-paper">
      {children}
    </a>
  );
}
