import type { MetadataRoute } from "next";
import { routing, type AppPathname } from "@/i18n/routing";
import { localizedPath, type AppHref } from "@/lib/seo";
import { getCatalog } from "@/lib/catalog";
import { site } from "@/config/site";

const PAGES = ["/", "/comercios", "/sumate", "/comprar", "/terminos", "/privacidad"] as const satisfies AppPathname[];

// One entry per page and locale, each listing its translations (hreflang)
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { businesses } = await getCatalog("es");
  const hrefs: AppHref[] = [
    ...PAGES,
    ...businesses.map((b) => ({ pathname: "/comercios/[slug]" as const, params: { slug: b.slug } })),
  ];

  return hrefs.flatMap((href) =>
    routing.locales.map((locale) => ({
      url: site.url + localizedPath(href, locale),
      alternates: {
        languages: Object.fromEntries(routing.locales.map((l) => [l, site.url + localizedPath(href, l)])),
      },
    })),
  );
}
