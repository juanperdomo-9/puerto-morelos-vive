import "server-only";
import QRCode from "qrcode";
import type { PDFPage } from "pdf-lib";
import { getPathname } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { site } from "@/config/site";
import { getCatalog, getPublicSettings } from "@/lib/catalog";
import { brandDoc, C, centered, cropMarks, drawFaro, MM, wrap, type Fonts } from "./pdf-kit";

// A5 portrait, 3 mm bleed, placed on an A4 sheet with crop marks
const W = 148 * MM;
const H = 210 * MM;
const BLEED = 3 * MM;
const SHEET = { w: 210 * MM, h: 297 * MM };
const OX = (SHEET.w - W) / 2;
const OY = (SHEET.h - H) / 2;

const COPY = {
  es: {
    kicker: "PASAPORTE DE DESCUENTOS · RIVIERA MAYA",
    title: ["Vive la Riviera", "como local.", "Paga menos."],
    lead: (total: number, places: number, zones: string | null) =>
      `Una tarjeta con ${total > 0 ? `hasta USD ${total} en beneficios` : "beneficios"} en ${
        places === 1 ? "un restaurante elegido" : places > 1 ? `${places} restaurantes elegidos` : "restaurantes elegidos"
      } de ${zones ?? "la Riviera Maya"}.`,
    steps: [
      ["Compras tu pasaporte", "Escanea el código y paga en un minuto."],
      ["Lo muestras", "En el restaurante abres tu pasaporte en el celular."],
      ["Te lo sellan", "El restaurante lo marca con su PIN y listo."],
    ],
    noExpiry: "No vence: lo usas hasta que se acaben los beneficios.",
    scan: "Escanea y cómpralo",
    approx: (usd: number) => `unos USD ${usd}`,
    whatsapp: "WhatsApp",
  },
  en: {
    kicker: "DISCOUNT PASSPORT · RIVIERA MAYA",
    title: ["Live the Riviera", "like a local.", "Spend less."],
    lead: (total: number, places: number, zones: string | null) =>
      `One card with ${total > 0 ? `up to USD ${total} in perks` : "perks"} at ${
        places === 1 ? "a hand-picked restaurant" : places > 1 ? `${places} hand-picked restaurants` : "hand-picked restaurants"
      } in ${zones ?? "the Riviera Maya"}.`,
    steps: [
      ["Get your passport", "Scan the code and pay in a minute."],
      ["Show it", "At the restaurant, open your passport on your phone."],
      ["Get stamped", "Staff confirm it with their PIN. Done."],
    ],
    noExpiry: "Never expires — use it until the perks run out.",
    scan: "Scan to get yours",
    approx: (usd: number) => `about USD ${usd}`,
    whatsapp: "WhatsApp",
  },
} as const;

async function drawSide(page: PDFPage, f: Fonts, locale: Locale, pdf: Awaited<ReturnType<typeof brandDoc>>["pdf"]) {
  const c = COPY[locale];
  const [settings, catalog] = await Promise.all([getPublicSettings(), getCatalog(locale)]);
  const x = OX;
  const y = OY;

  // Background + air-mail stripe at the bottom
  page.drawRectangle({ x: x - BLEED, y: y - BLEED, width: W + 2 * BLEED, height: H + 2 * BLEED, color: C.paper });
  const stripe = 4 * MM;
  for (let i = -2, sx = x - BLEED; sx < x + W + BLEED; i++, sx += 6 * MM) {
    page.drawRectangle({ x: sx, y: y - BLEED, width: 4 * MM, height: stripe + BLEED, color: i % 2 ? C.reef : C.coral });
  }

  const m = 12 * MM;
  // Wordmark
  drawFaro(page, x + m, y + H - m + 1 * MM, 10 * MM, C.ink, 1.2);
  page.drawText("Puerto Morelos Vive!", { x: x + m + 12 * MM, y: y + H - m - 6 * MM, size: 13, font: f.display, color: C.ink });

  // Kicker + headline
  let ty = y + H - 34 * MM;
  page.drawText(c.kicker, { x: x + m, y: ty, size: 7, font: f.bold, color: C.coral });
  ty -= 13 * MM;
  c.title.forEach((line, i) => {
    if (i === 2) page.drawRectangle({ x: x + m, y: ty - 1.5 * MM, width: f.display.widthOfTextAtSize(line, 34), height: 3.2 * MM, color: C.sun });
    page.drawText(line, { x: x + m, y: ty, size: 34, font: f.display, color: C.ink });
    ty -= 12.5 * MM;
  });

  // Lead
  ty -= 1 * MM;
  for (const line of wrap(c.lead(catalog.totalValueUsd, catalog.businesses.length, catalog.zones), f.regular, 10, W - 2 * m)) {
    page.drawText(line, { x: x + m, y: ty, size: 10, font: f.regular, color: C.ink });
    ty -= 5 * MM;
  }

  // Steps
  ty -= 5 * MM;
  c.steps.forEach(([title, text], i) => {
    page.drawText(String(i + 1).padStart(2, "0"), { x: x + m, y: ty - 1 * MM, size: 20, font: f.display, color: C.coral });
    page.drawText(title, { x: x + m + 13 * MM, y: ty + 1.5 * MM, size: 10.5, font: f.bold, color: C.ink });
    page.drawText(text, { x: x + m + 13 * MM, y: ty - 3.5 * MM, size: 8.5, font: f.regular, color: C.muted });
    ty -= 13 * MM;
  });

  // Price + QR block
  const boxH = 46 * MM;
  const boxY = y + stripe + 8 * MM;
  page.drawRectangle({ x: x + m, y: boxY, width: W - 2 * m, height: boxH, color: C.ink });
  const qrUrl = site.url + getPathname({ href: "/comprar", locale });
  const qr = await pdf.embedPng(await QRCode.toBuffer(qrUrl, { errorCorrectionLevel: "M", margin: 1, width: 600 }));
  const q = 34 * MM;
  page.drawRectangle({ x: x + W - m - q - 6 * MM, y: boxY + (boxH - q) / 2 - 1.5 * MM, width: q + 3 * MM, height: q + 3 * MM, color: C.white });
  page.drawImage(qr, { x: x + W - m - q - 4.5 * MM, y: boxY + (boxH - q) / 2, width: q, height: q });

  const px = x + m + 7 * MM;
  page.drawText(c.scan.toUpperCase(), { x: px, y: boxY + boxH - 11 * MM, size: 7.5, font: f.bold, color: C.sun });
  const price = `$${settings.priceMxn} MXN`;
  page.drawText(price, { x: px, y: boxY + boxH - 25 * MM, size: 26, font: f.display, color: C.sun });
  page.drawText(c.approx(settings.priceUsd), { x: px, y: boxY + boxH - 31 * MM, size: 9, font: f.regular, color: C.paper });
  for (const [i, line] of wrap(c.noExpiry, f.regular, 7, 52 * MM).entries()) {
    page.drawText(line, { x: px, y: boxY + 9 * MM - i * 3.5 * MM, size: 7, font: f.regular, color: C.paper });
  }
  if (settings.contact.whatsapp) {
    centered(page, `${c.whatsapp} +${settings.contact.whatsapp}`, x + W / 2, boxY - 5.5 * MM, f.regular, 8, C.ink);
  }

  cropMarks(page, x, y, W, H, BLEED);
}

/** Two-page A5 flyer (Spanish front, English back) with live price and perks */
export async function hotelFlyerPdf() {
  const { pdf, fonts } = await brandDoc("Puerto Morelos Vive! · Flyer");
  for (const locale of ["es", "en"] as const) {
    await drawSide(pdf.addPage([SHEET.w, SHEET.h]), fonts, locale, pdf);
  }
  return pdf.save();
}
