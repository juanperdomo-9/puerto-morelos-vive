import { locale as rootLocale } from "next/root-params";
import type { Locale } from "@/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { LegalPage } from "@/components/layout/LegalPage";

export async function generateMetadata() {
  return pageMetadata((await rootLocale()) as Locale, "/privacidad", { title: "privacyTitle", description: "privacyDescription" });
}

export default async function Page() {
  return <LegalPage locale={(await rootLocale()) as Locale} doc="privacy" />;
}
