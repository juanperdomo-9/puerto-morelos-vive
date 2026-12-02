import { getTranslations } from "next-intl/server";
import { Link } from "@/components/ui/Link";
import { Stamp } from "@/components/graphics/Stamp";
import { Guilloche } from "@/components/graphics/Guilloche";
import { PageTransition } from "@/components/motion/PageTransition";

/** Placeholder for pages built in later phases */
export async function ComingSoon({ title }: { title: string }) {
  const t = await getTranslations("soon");

  return (
    <PageTransition>
      <section className="relative min-h-[80svh] overflow-hidden pt-[calc(var(--header-h)+64px)] pb-24">
        <Guilloche className="pointer-events-none absolute -right-40 top-10 hidden md:block w-[620px] text-reef opacity-[0.14]" />
        <div className="wrap relative grid items-center gap-12 lg:grid-cols-[1fr_auto]">
          <div>
            <p data-reveal className="eyebrow text-coral-deep">{t("kicker")}</p>
            <h1 data-split className="mt-4 font-display text-[clamp(44px,7vw,96px)] leading-[0.95]">{title}</h1>
            <p data-reveal className="mt-6 max-w-lg text-lg text-ink-soft">{t("text")}</p>
            <div data-reveal className="mt-9">
              <Link href="/" className="ticket">{t("back")}</Link>
            </div>
          </div>
          <div data-reveal className="mx-auto w-48 -rotate-12 text-coral lg:w-64">
            <Stamp id="soon" text={`${t("title").toUpperCase()} · `} emblem="faro" shape="double" />
          </div>
        </div>
      </section>
    </PageTransition>
  );
}
