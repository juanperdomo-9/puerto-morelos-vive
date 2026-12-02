import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n/routing";
import { PageTransition } from "@/components/motion/PageTransition";
import { Guilloche } from "@/components/graphics/Guilloche";

// Bump when the legal texts in messages/*.json change
const UPDATED = "2026-10-31";

type Section = { title: string; body: string };

/** Terms / privacy: numbered clauses on a passport page */
export async function LegalPage({ locale, doc }: { locale: Locale; doc: "terms" | "privacy" }) {
  const [t, meta] = await Promise.all([getTranslations("legal"), getTranslations("meta")]);
  const date = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(UPDATED));

  return (
    <PageTransition>
      <section className="relative overflow-x-clip pt-[calc(var(--header-h)+48px)] pb-24">
        <Guilloche className="pointer-events-none absolute -right-48 top-10 hidden md:block w-[560px] text-reef opacity-[0.1]" />
        <div className="wrap relative grid gap-12 lg:grid-cols-[1fr_2fr]">
          <header className="lg:sticky lg:top-28 lg:self-start">
            <h1 data-split className="font-display text-[clamp(40px,5vw,72px)] leading-[0.95]">
              {meta(doc === "terms" ? "termsTitle" : "privacyTitle")}
            </h1>
            <p className="eyebrow mt-6 text-muted">{t("updated", { date })}</p>
          </header>
          <ol className="grid gap-10">
            {(t.raw(doc) as Section[]).map((s, i) => (
              <li key={i} data-reveal className="grid gap-3 border-t border-dashed border-ink/30 pt-6 sm:grid-cols-[64px_1fr]">
                <span aria-hidden="true" className="font-display text-3xl text-coral">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <h2 className="text-xl font-semibold">{s.title}</h2>
                  <p className="mt-2 max-w-2xl text-ink-soft">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </PageTransition>
  );
}
