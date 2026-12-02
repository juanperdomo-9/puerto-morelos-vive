import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // Personal card pages and the admin panel are never indexed
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/es/tarjeta/", "/en/card/"] },
    sitemap: `${site.url}/sitemap.xml`,
  };
}
