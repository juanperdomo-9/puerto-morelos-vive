import { getTranslations } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { getCatalog, getPublicSettings } from "@/lib/catalog";
import { PageTransition } from "@/components/motion/PageTransition";
import { Magnetic } from "@/components/motion/Magnetic";
import { Guilloche } from "@/components/graphics/Guilloche";
import { Stamp } from "@/components/graphics/Stamp";
import { JoinForm } from "@/components/join/JoinForm";
import { applyToJoin } from "./actions";

export async function generateMetadata() {
  return pageMetadata((await rootLocale()) as Locale, "/sumate", { title: "joinTitle", description: "joinDescription" });
}

type Step = { title: string; text: string };

export default async function JoinPage() {
  const locale = (await rootLocale()) as Locale;
  const [t, tBand, catalog, settings] = await Promise.all([
    getTranslations("join"),
    getTranslations("joinBand"),
    getCatalog(locale),
    getPublicSettings(),
  ]);
  const whatsapp = settings.contact.whatsapp;

  return (
    <PageTransition>
      {/* ------------------------------------------------------------ Intro */}
      <section className="relative overflow-x-clip pt-[calc(var(--header-h)+48px)] pb-20">
        <Guilloche className="pointer-events-none absolute -right-40 top-16 hidden md:block w-[620px] text-coral opacity-[0.1]" />
        <div className="wrap relative grid gap-12 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <p data-reveal className="eyebrow text-coral-deep">{t("kicker")}</p>
            <h1 data-split className="mt-4 font-display text-[clamp(44px,6.6vw,96px)] leading-[0.95]">{t("title")}</h1>
            <p className="mt-7 max-w-xl text-lg text-ink-soft">{t("intro")}</p>
          </div>
          <ul className="grid gap-4">
            {(["exclusive", "reach", "choose"] as const).map((p, i) => (
              <li key={p} data-reveal className="flex items-start gap-4 rounded-xl border border-ink/12 bg-card p-5" style={{ rotate: `${[-0.6, 0.5, -0.3][i]}deg` }}>
                <span aria-hidden="true" className="font-display text-3xl leading-none text-coral">{i + 1}</span>
                <span className="font-semibold">{tBand(`points.${p}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ------------------------------------------------------------ Steps */}
      <section className="wrap border-t border-dashed border-ink/30 py-20">
        <h2 data-split className="mb-12 font-display text-[clamp(32px,3.6vw,48px)]">{t("stepsTitle")}</h2>
        <ol className="grid gap-10 md:grid-cols-3">
          {(t.raw("steps") as Step[]).map((step, i) => (
            <li key={i} data-reveal className="relative pt-14">
              <span aria-hidden="true" className="absolute left-0 top-0 font-display text-[64px] leading-none text-sun [-webkit-text-stroke:1px_var(--color-ink)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mb-2 text-xl font-semibold">{step.title}</h3>
              <p className="text-ink-soft">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ------------------------------------------------------------- Form */}
      <section id="formulario" data-theme="dark" className="relative overflow-hidden bg-ink py-20 text-paper lg:py-28">
        <Guilloche className="pointer-events-none absolute -left-40 bottom-0 w-[600px] text-sun opacity-[0.08]" />
        <div className="wrap relative grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-start">
          <div className="lg:sticky lg:top-28">
            <h2 data-split className="font-display text-[clamp(38px,5vw,68px)] leading-[0.98] text-sun">{t("formTitle")}</h2>
            <p data-reveal className="mt-5 max-w-sm text-lg text-paper/80">{t("formIntro")}</p>
            <div data-reveal className="mt-10 hidden w-40 rotate-[-10deg] text-coral lg:block">
              <Stamp id="join-form" text="PUERTO MORELOS VIVE! · GRATIS · FREE · " emblem="faro" shape="double" />
            </div>
          </div>
          <div className="text-ink">
            <JoinForm action={applyToJoin.bind(null, locale)} cities={catalog.allCities.map((c) => ({ value: c.id, label: c.name }))} />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- Hotels */}
      <section className="wrap grid gap-8 py-20 md:grid-cols-[auto_1fr_auto] md:items-center">
        <div aria-hidden="true" className="w-24 rotate-6 text-reef">
          <Stamp id="hotels" text="HOTEL · HUÉSPEDES · GUESTS · " emblem="palma" />
        </div>
        <div data-reveal>
          <h2 className="font-display text-[clamp(30px,3vw,42px)] leading-tight">{t("hotelsTitle")}</h2>
          <p className="mt-2 max-w-xl text-lg text-ink-soft">{t("hotelsText")}</p>
        </div>
        {whatsapp && (
          <Magnetic>
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(t("hotelsMessage"))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="ticket"
            >
              {t("hotelsCta")}
            </a>
          </Magnetic>
        )}
      </section>
    </PageTransition>
  );
}
