import { getTranslations } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { getCatalog, getPublicSettings } from "@/lib/catalog";
import { isPaymentsEnabled } from "@/lib/mercadopago";
import { PageTransition } from "@/components/motion/PageTransition";
import { Guilloche } from "@/components/graphics/Guilloche";
import { BuyForm } from "@/components/buy/BuyForm";
import { startCheckout } from "./actions";

export async function generateMetadata() {
  return pageMetadata((await rootLocale()) as Locale, "/comprar", { title: "buyTitle", description: "buyDescription" });
}

export default async function BuyPage() {
  const locale = (await rootLocale()) as Locale;
  const [t, tm, settings, catalog] = await Promise.all([getTranslations("buy"), getTranslations("meta"), getPublicSettings(), getCatalog(locale)]);
  const enabled = isPaymentsEnabled();

  return (
    <PageTransition>
      <section className="relative overflow-x-clip pt-[calc(var(--header-h)+48px)] pb-24">
        <Guilloche className="pointer-events-none absolute -right-48 top-10 hidden md:block w-[600px] text-reef opacity-[0.1]" />
        <div className="wrap relative">
          <header className="mb-12 max-w-2xl">
            <p data-reveal className="eyebrow text-coral-deep">{t("kicker")}</p>
            <h1 data-split className="mt-4 font-display text-[clamp(44px,6.4vw,88px)] leading-[0.95]">{t("title")}</h1>
            <p className="mt-6 text-lg text-ink-soft">{t("intro")}</p>
          </header>

          {enabled ? (
            <BuyForm
              action={startCheckout.bind(null, locale)}
              priceMxn={settings.priceMxn}
              priceUsd={settings.priceUsd}
              totalUsd={catalog.totalValueUsd}
              places={catalog.businesses.length}
              zones={catalog.zones ?? tm("zonesFallback")}
            />
          ) : (
            <div className="max-w-xl rounded-2xl bg-card p-8">
              <h2 className="font-display text-3xl">{t("closedTitle")}</h2>
              <p className="mt-3 text-ink-soft">{settings.contact.whatsapp ? t("closedText") : t("closedTextNoContact")}</p>
              {settings.contact.whatsapp && (
                <a href={`https://wa.me/${settings.contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="ticket mt-6">
                  {t("closedCta")}
                </a>
              )}
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}
