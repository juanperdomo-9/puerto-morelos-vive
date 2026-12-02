import type { Metadata, Viewport } from "next";
import { locale as rootLocale } from "next/root-params";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { site } from "@/config/site";
import { siteDescription } from "@/lib/seo";
import type { Locale } from "@/i18n/routing";
import { gloock, instrument } from "../fonts";
import "../globals.css";

/**
 * Runs before first paint: flags JS (enables reveal states) and decides
 * whether the intro plays (once per session, never with reduced motion,
 * never on phones: there the page itself should be the first thing seen).
 */
const bootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(sessionStorage.getItem('pmv-pre')||matchMedia('(prefers-reduced-motion: reduce), (max-width: 767px)').matches)d.classList.add('no-preload')}catch(e){d.classList.add('no-preload')}})();`;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  const description = await siteDescription((await rootLocale()) as Locale);
  return {
    metadataBase: new URL(site.url),
    title: { default: t("defaultTitle"), template: `%s · ${t("siteName")}` },
    description,
    applicationName: t("siteName"),
    twitter: { card: "summary_large_image" },
  };
}

export const viewport: Viewport = {
  themeColor: "#14213d",
};

/** Document shell shared by the public site (site) and the card (card) */
export default async function LocaleLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale();
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <html lang={locale} className={`${gloock.variable} ${instrument.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
