import { getPathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

/**
 * Per-passport web app manifest: "Add to home screen" opens this exact
 * passport full-screen, like an app. The token is already in the URL the
 * holder is on, so nothing new is exposed.
 */
export async function GET(_: Request, { params }: RouteContext<"/[locale]/tarjeta/[token]/manifest.webmanifest">) {
  const { locale: raw, token } = await params;
  const locale = (routing.locales as readonly string[]).includes(raw) ? (raw as Locale) : routing.defaultLocale;
  if (!/^[A-Za-z0-9_-]{20,30}$/.test(token)) return new Response("Not found", { status: 404 });

  const start = getPathname({ href: { pathname: "/tarjeta/[token]", params: { token } }, locale });
  const manifest = {
    name: "Puerto Morelos Vive!",
    short_name: locale === "es" ? "Mi pasaporte" : "My passport",
    id: start,
    start_url: start,
    scope: start,
    display: "standalone",
    orientation: "portrait",
    background_color: "#14213d",
    theme_color: "#14213d",
    lang: locale,
    icons: [
      { src: "/api/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/api/icon/512", sizes: "512x512", type: "image/png" },
      { src: "/api/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return Response.json(manifest, { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "private, max-age=3600" } });
}
