import { getTranslations } from "next-intl/server";
import { Link } from "@/components/ui/Link";
import { Stamp } from "@/components/graphics/Stamp";
import { Guilloche } from "@/components/graphics/Guilloche";

/** 404 inside the site: a "not found" stamp and two ways back */
export default async function NotFound() {
  const t = await getTranslations("notFound");
  return (
    <section className="relative min-h-[80svh] overflow-hidden pt-[calc(var(--header-h)+64px)] pb-24">
      <Guilloche className="pointer-events-none absolute -right-40 top-10 hidden md:block w-[620px] text-coral opacity-[0.12]" />
      <div className="wrap relative grid items-center gap-12 lg:grid-cols-[1fr_auto]">
        <div>
          <p className="eyebrow text-coral-deep">404</p>
          <h1 className="mt-4 max-w-3xl font-display text-[clamp(44px,7vw,96px)] leading-[0.95]">{t("title")}</h1>
          <p className="mt-6 max-w-lg text-lg text-ink-soft">{t("text")}</p>
          <div className="mt-9 flex flex-wrap items-center gap-6">
            <Link href="/comercios" className="ticket">{t("places")}</Link>
            <Link href="/" className="font-semibold underline decoration-sun decoration-[3px] underline-offset-[6px]">{t("home")}</Link>
          </div>
        </div>
        <div className="mx-auto w-52 rotate-[-14deg] text-coral lg:w-72">
          <Stamp id="not-found" text={`${t("stamp")} · 404 · `} emblem="brujula" shape="double" />
        </div>
      </div>
    </section>
  );
}
