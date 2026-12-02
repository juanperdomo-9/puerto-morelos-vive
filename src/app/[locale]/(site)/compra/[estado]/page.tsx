import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import type { Locale } from "@/i18n/routing";
import { localizedPath } from "@/lib/seo";
import { site } from "@/config/site";
import { getPublicSettings } from "@/lib/catalog";
import { getPayment } from "@/lib/mercadopago";
import { applyPayment, getOrderResult } from "@/lib/orders";
import { Link } from "@/components/ui/Link";
import { PageTransition } from "@/components/motion/PageTransition";
import { PassportCover } from "@/components/graphics/PassportCover";
import { Stamp } from "@/components/graphics/Stamp";
import { AutoRefresh } from "@/components/buy/AutoRefresh";

export function generateStaticParams() {
  return [{ estado: "ok" }, { estado: "pending" }, { estado: "failed" }];
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");
  return { title: t("purchaseTitle"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default function PurchaseResultPage(props: PageProps<"/[locale]/compra/[estado]">) {
  return (
    <PageTransition>
      <section className="wrap grid min-h-[80svh] place-items-center pt-[calc(var(--header-h)+40px)] pb-24">
        <Suspense fallback={<PassportCover className="w-32 animate-pulse" title="" />}>
          <Result {...props} />
        </Suspense>
      </section>
    </PageTransition>
  );
}

/** Reads the order live; if Mercado Pago's webhook hasn't arrived yet, asks MP directly */
async function Result({ params, searchParams }: PageProps<"/[locale]/compra/[estado]">) {
  const locale = (await rootLocale()) as Locale;
  const [{ estado }, sp] = await Promise.all([params, searchParams]);
  const orderId = String(sp.order ?? "");
  const paymentId = String(sp.payment_id ?? "");
  const t = await getTranslations("purchase");
  const { contact } = await getPublicSettings();

  let order = await getOrderResult(orderId);
  if (order && order.status !== "approved" && paymentId && paymentId !== "null") {
    try {
      const payment = await getPayment(paymentId);
      if (payment && payment.orderId === orderId) {
        await applyPayment(payment);
        order = await getOrderResult(orderId);
      }
    } catch (error) {
      console.error("[purchase result]", error);
    }
  }

  const contactLink = contact.whatsapp && (
    <a href={`https://wa.me/${contact.whatsapp}`} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
      {t("contact")}
    </a>
  );

  if (!order) {
    return <Message title={t("unknownTitle")} text={t("unknownText")}>{contactLink}</Message>;
  }

  // Paid: the passport exists — open it or save it to WhatsApp
  if (order.status === "approved" && order.token) {
    const url = site.url + localizedPath({ pathname: "/tarjeta/[token]", params: { token: order.token } }, locale);
    const text = encodeURIComponent(t("saveText", { url }));
    return (
      <div className="grid max-w-xl justify-items-center gap-6 text-center">
        <div className="relative">
          <PassportCover className="w-40 -rotate-6 drop-shadow-[0_30px_40px_rgb(20_33_61/0.4)]" title="" />
          <div className="purchase-stamp absolute -bottom-6 -right-10 w-28 text-coral mix-blend-multiply">
            <Stamp id="purchase-ok" text="PAGADO · PAID · " emblem="faro" />
          </div>
        </div>
        <h1 className="font-display text-[clamp(36px,5vw,56px)] leading-tight">{t("okTitle", { name: order.name.split(" ")[0] })}</h1>
        <p className="text-lg text-ink-soft">{t("okText")}</p>
        <div className="flex flex-wrap justify-center gap-4">
          <a href={url} className="ticket">{t("open")}</a>
          <a
            href={order.whatsapp ? `https://wa.me/${order.whatsapp}?text=${text}` : `https://wa.me/?text=${text}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-14 items-center rounded-full bg-[#25d366] px-6 font-semibold text-[#08311a]"
          >
            {t("save")}
          </a>
        </div>
        {order.code && <p className="text-sm text-muted">{t("code", { code: order.code })}</p>}
      </div>
    );
  }

  if (order.status === "rejected" || order.status === "cancelled" || estado === "failed") {
    return (
      <Message title={t("failedTitle")} text={t("failedText")}>
        <Link href="/comprar" className="ticket">{t("retry")}</Link>
      </Message>
    );
  }

  // Back from checkout but not confirmed yet: keep checking for a while
  if (estado === "ok") {
    return (
      <Message title={t("processingTitle")} text={t("processingText")}>
        <AutoRefresh />
      </Message>
    );
  }

  return <Message title={t("pendingTitle")} text={t("pendingText")}>{contactLink}</Message>;
}

function Message({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="grid max-w-xl justify-items-center gap-5 text-center">
      <PassportCover className="w-28 -rotate-6" title="" />
      <h1 className="font-display text-[clamp(32px,4.4vw,48px)] leading-tight">{title}</h1>
      <p className="text-lg text-ink-soft">{text}</p>
      {children}
    </div>
  );
}
