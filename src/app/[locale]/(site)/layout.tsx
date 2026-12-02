import { getTranslations } from "next-intl/server";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { Cursor } from "@/components/motion/Cursor";
import { Preloader } from "@/components/motion/Preloader";

/**
 * The public site: header, footer, intro, smooth scroll and the itinerary
 * pointer. The card (/tarjeta) lives outside this group on purpose: it has
 * to be fast and quiet at a restaurant's counter.
 */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("a11y");
  return (
    <>
      <a href="#main" className="fixed left-4 top-4 z-[400] -translate-y-24 rounded bg-ink px-4 py-2 text-paper transition-transform focus:translate-y-0">
        {t("skip")}
      </a>
      <Preloader />
      <SmoothScroll>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </SmoothScroll>
      <Cursor />
    </>
  );
}
