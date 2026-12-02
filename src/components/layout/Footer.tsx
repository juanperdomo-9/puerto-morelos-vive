import { getTranslations } from "next-intl/server";
import { Link } from "@/components/ui/Link";
import { Stamp } from "@/components/graphics/Stamp";
import { getPublicSettings } from "@/lib/catalog";

export async function Footer() {
  const [t, { contact }] = await Promise.all([getTranslations(), getPublicSettings()]);

  return (
    <footer data-theme="dark" className="relative overflow-hidden bg-ink pt-20 text-paper">
      <div className="wrap grid gap-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <p className="max-w-sm text-lg text-paper/80">{t("footer.tagline")}</p>

        <nav aria-label={t("a11y.mainNav")} className="grid content-start gap-3">
          <Link href="/comercios" className="w-fit hover:text-sun">{t("nav.places")}</Link>
          <Link href="/sumate" className="w-fit hover:text-sun">{t("nav.join")}</Link>
          <Link href="/comprar" className="w-fit hover:text-sun">{t("nav.buy")}</Link>
        </nav>

        <div className="grid content-start gap-2">
          <p className="eyebrow text-paper/60">{t("footer.contact")}</p>
          {contact.name && <p className="font-display text-2xl">{contact.name}</p>}
          {contact.whatsapp && (
            <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="w-fit underline decoration-sun decoration-2 underline-offset-4 hover:text-sun">
              {t("footer.whatsapp")}
            </a>
          )}
        </div>
      </div>

      {/* Giant wordmark uncovered by an ink sweep as you reach the end */}
      <div className="relative mt-16">
        <p
          data-ink-reveal
          aria-hidden="true"
          className="wrap select-none whitespace-nowrap font-display text-[15.5vw] leading-[0.82] tracking-[-0.02em] text-sun"
        >
          {t("footer.wordmark")}
        </p>
        <div data-speed="0.4" className="absolute right-[6%] -top-10 w-28 rotate-12 text-coral md:w-40">
          <Stamp id="footer" text="PUERTO MORELOS VIVE! · RIVIERA MAYA · " emblem="faro" shape="double" />
        </div>
      </div>

      <div className="wrap flex flex-wrap justify-between gap-2 border-t border-paper/15 py-6 text-sm text-paper/60">
        <span>{t("footer.rights")}</span>
        <nav aria-label={t("footer.legalNav")} className="flex gap-5">
          <Link href="/terminos" className="hover:text-sun">{t("footer.terms")}</Link>
          <Link href="/privacidad" className="hover:text-sun">{t("footer.privacy")}</Link>
        </nav>
        <span>{t("footer.madeIn")}</span>
      </div>
    </footer>
  );
}
