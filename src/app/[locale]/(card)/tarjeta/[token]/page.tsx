import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import type { Locale } from "@/i18n/routing";
import { getCardView } from "@/lib/cards";
import { getPublicSettings } from "@/lib/catalog";
import { localizedPath } from "@/lib/seo";
import { site } from "@/config/site";
import { PassportCover } from "@/components/graphics/PassportCover";
import { Passport } from "@/components/card/Passport";
import { ActivateForm } from "@/components/card/ActivateForm";
import { activate, redeemOffer, verifyPin } from "./actions";

// Cache Components needs one param to validate the route; it simply 404s
export function generateStaticParams() {
  return [{ token: "__preview__" }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/tarjeta/[token]">): Promise<Metadata> {
  const locale = (await rootLocale()) as Locale;
  const { token } = await params;
  const t = await getTranslations("meta");
  const path = localizedPath({ pathname: "/tarjeta/[token]", params: { token } }, locale);
  return {
    title: t("cardTitle"),
    // Personal page: never indexed, never shared with a referrer
    robots: { index: false, follow: false },
    referrer: "no-referrer",
    // Installable: "Add to home screen" opens this passport like an app
    manifest: `${path}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: t("cardTitle"), statusBarStyle: "black-translucent" },
    icons: { apple: "/api/icon/180" },
  };
}

export default function CardPage({ params }: PageProps<"/[locale]/tarjeta/[token]">) {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <CardContent params={params} />
    </Suspense>
  );
}

/** Read live on every request: stamps change at the counter */
async function CardContent({ params }: { params: PageProps<"/[locale]/tarjeta/[token]">["params"] }) {
  const locale = (await rootLocale()) as Locale;
  const { token } = await params;
  const [view, settings] = await Promise.all([getCardView(token, locale), getPublicSettings()]);
  if (!view) notFound();

  const url = site.url + localizedPath({ pathname: "/tarjeta/[token]", params: { token } }, locale);

  if (view.status === "unassigned") {
    return <ActivateForm action={activate.bind(null, locale, token)} />;
  }
  if (view.status === "void") {
    const t = await getTranslations("card");
    return (
      <section className="grid min-h-svh place-items-center px-6 text-center text-paper">
        <div className="max-w-sm">
          <h1 className="font-display text-4xl">{t("voidTitle")}</h1>
          <p className="mt-4 text-paper/80">{t("voidText", { code: view.code })}</p>
        </div>
      </section>
    );
  }

  return (
    <Passport
      view={view}
      url={url}
      contactWhatsapp={settings.contact.whatsapp}
      verifyPin={verifyPin.bind(null, token)}
      redeem={redeemOffer.bind(null, locale, token)}
    />
  );
}

function CardSkeleton() {
  return (
    <div className="grid min-h-svh place-items-center">
      <PassportCover className="w-40 animate-pulse opacity-80" title="" />
    </div>
  );
}
