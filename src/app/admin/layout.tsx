import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { adminMessages, adminT } from "@/lib/admin/i18n";
import { gloock, instrument } from "../fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: adminT("meta.title"),
  robots: { index: false, follow: false },
};

/** Root layout of the team panel (separate from the public [locale] site) */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${gloock.variable} ${instrument.variable}`}>
      <body className="min-h-svh">
        <NextIntlClientProvider locale="es" messages={adminMessages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
