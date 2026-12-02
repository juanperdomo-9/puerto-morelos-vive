import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["es", "en"],
  defaultLocale: "es",
  localePrefix: "always",
  // Remember the visitor's language choice for a year
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
  // Translated slugs: keys are the internal (Spanish) routes
  pathnames: {
    "/": "/",
    "/comercios": { es: "/comercios", en: "/places" },
    "/comercios/[slug]": { es: "/comercios/[slug]", en: "/places/[slug]" },
    "/sumate": { es: "/sumate", en: "/join" },
    "/comprar": { es: "/comprar", en: "/buy" },
    "/compra/[estado]": { es: "/compra/[estado]", en: "/purchase/[estado]" },
    "/terminos": { es: "/terminos", en: "/terms" },
    "/tarjeta/[token]": { es: "/tarjeta/[token]", en: "/card/[token]" },
    "/privacidad": { es: "/privacidad", en: "/privacy" },
  },
});

export type Locale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof routing.pathnames;
