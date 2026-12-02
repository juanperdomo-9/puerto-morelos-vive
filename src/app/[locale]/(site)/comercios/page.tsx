import { getTranslations } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { getCatalog } from "@/lib/catalog";
import { Link } from "@/components/ui/Link";
import { Magnetic } from "@/components/motion/Magnetic";
import { PageTransition } from "@/components/motion/PageTransition";
import { Guilloche } from "@/components/graphics/Guilloche";
import { GuideBrowser } from "@/components/places/GuideBrowser";

export async function generateMetadata() {
  return pageMetadata((await rootLocale()) as Locale, "/comercios", { title: "placesTitle", description: "placesDescription" });
}

export default async function PlacesPage() {
  const locale = (await rootLocale()) as Locale;
  const [t, catalog] = await Promise.all([getTranslations("guide"), getCatalog(locale)]);

  return (
    <PageTransition>
      <section className="relative overflow-x-clip pt-[calc(var(--header-h)+48px)] pb-24">
        <Guilloche className="pointer-events-none absolute -right-48 top-12 hidden md:block w-[620px] text-reef opacity-[0.12]" />
        <div className="wrap relative">
          <header className="mb-14 grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <p data-reveal className="eyebrow text-coral-deep">{t("kicker")}</p>
              <h1 data-split className="mt-4 font-display text-[clamp(44px,6.4vw,92px)] leading-[0.95]">{t("title")}</h1>
            </div>
            <p data-reveal data-reveal-delay="0.2" className="max-w-md text-lg text-ink-soft lg:justify-self-end">{t("intro")}</p>
          </header>

          <h2 className="sr-only">{t("listTitle")}</h2>
          <GuideBrowser places={catalog.businesses} cities={catalog.cities} categories={catalog.categories} />
        </div>
      </section>

      <section data-theme="dark" className="bg-ink py-16 text-paper">
        <div className="wrap flex flex-wrap items-center justify-between gap-8">
          <h2 data-split className="max-w-xl font-display text-[clamp(30px,3.6vw,48px)] leading-tight">{t("ctaTitle")}</h2>
          <Magnetic>
            <Link href="/comprar" className="ticket !bg-sun !text-ink hover:!bg-paper">{t("cta")}</Link>
          </Magnetic>
        </div>
      </section>
    </PageTransition>
  );
}
