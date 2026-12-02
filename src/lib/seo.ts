import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getPathname } from "@/i18n/navigation";
import { routing, type AppPathname, type Locale } from "@/i18n/routing";
import { getCatalog, getPublicSettings } from "@/lib/catalog";

/** Any internal route: a static pathname or one with params */
export type AppHref = Parameters<typeof getPathname>[0]["href"];

/** Absolute-path URL of an internal route in a given locale */
export const localizedPath = (href: AppHref, locale: Locale) => getPathname({ href, locale });

/** The site's default description, with the live price and the towns that have partner places */
export async function siteDescription(locale: Locale) {
  const [t, catalog, settings] = await Promise.all([getTranslations({ locale, namespace: "meta" }), getCatalog(locale), getPublicSettings()]);
  return t("description", { price: settings.priceMxn, places: catalog.businesses.length, zones: catalog.zones ?? t("zonesFallback") });
}

type Texts =
  /** Keys inside the "meta" namespace */
  | { title: string; description: string }
  /** Already-translated strings (e.g. a business name from the database) */
  | { raw: { title: string; description: string; image?: string } };

/**
 * Per-page metadata with translated title/description, canonical URL and
 * hreflang alternates for every locale (+ x-default → Spanish).
 */
export async function pageMetadata(locale: Locale, href: AppHref | AppPathname, texts?: Texts): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "meta" });
  const languages = Object.fromEntries(routing.locales.map((l) => [l, localizedPath(href as AppHref, l)]));

  const title = !texts ? t("defaultTitle") : "raw" in texts ? texts.raw.title : t(texts.title);
  const description = !texts ? await siteDescription(locale) : "raw" in texts ? texts.raw.description : t(texts.description);
  const image = texts && "raw" in texts ? texts.raw.image : undefined;

  return {
    title: texts ? title : { absolute: title },
    description,
    alternates: {
      canonical: localizedPath(href as AppHref, locale),
      languages: { ...languages, "x-default": localizedPath(href as AppHref, routing.defaultLocale) },
    },
    openGraph: {
      title,
      description,
      url: localizedPath(href as AppHref, locale),
      siteName: t("siteName"),
      locale: locale === "es" ? "es_MX" : "en_US",
      type: "website",
      // Our own openGraph replaces the inherited file-based image, so name it explicitly
      images: [image ? { url: image } : { url: `/${locale}/opengraph-image`, width: 1200, height: 630, alt: t("siteName") }],
    },
  };
}
