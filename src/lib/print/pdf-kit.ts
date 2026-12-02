import "server-only";
import fontkit from "@pdf-lib/fontkit";
import { degrees, PDFDocument, PDFFont, PDFPage, rgb, StandardFonts } from "pdf-lib";

/* Shared helpers for the print files (card sheets, hotel flyer). */

export const MM = 72 / 25.4;
export const C = {
  ink: rgb(20 / 255, 33 / 255, 61 / 255),
  inkDeep: rgb(12 / 255, 21 / 255, 40 / 255),
  paper: rgb(245 / 255, 239 / 255, 227 / 255),
  gold: rgb(226 / 255, 180 / 255, 67 / 255),
  sun: rgb(246 / 255, 196 / 255, 69 / 255),
  coral: rgb(224 / 255, 87 / 255, 58 / 255),
  reef: rgb(30 / 255, 154 / 255, 160 / 255),
  muted: rgb(107 / 255, 106 / 255, 100 / 255),
  white: rgb(1, 1, 1),
};

let gloockBytes: ArrayBuffer | null | undefined;

/** Gloock (display font) from Google Fonts, cached per server process */
async function gloock() {
  if (gloockBytes !== undefined) return gloockBytes;
  try {
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Gloock", { headers: { "User-Agent": "Mozilla/5.0" } })).text();
    const url = /src: url\((.+?\.ttf)\)/.exec(css)?.[1];
    gloockBytes = url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    gloockBytes = null;
  }
  return gloockBytes;
}

export type Fonts = { display: PDFFont; bold: PDFFont; regular: PDFFont; italic: PDFFont; mono: PDFFont };

/** New document with the brand fonts (Helvetica stands in if Gloock can't load) */
export async function brandDoc(title: string) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.setAuthor("Puerto Morelos Vive!");
  pdf.registerFontkit(fontkit);
  const g = await gloock();
  const fonts: Fonts = {
    display: g ? await pdf.embedFont(g, { subset: true }) : await pdf.embedFont(StandardFonts.TimesRoman),
    bold: await pdf.embedFont(StandardFonts.HelveticaBold),
    regular: await pdf.embedFont(StandardFonts.Helvetica),
    italic: await pdf.embedFont(StandardFonts.HelveticaOblique),
    mono: await pdf.embedFont(StandardFonts.CourierBold),
  };
  return { pdf, fonts };
}

// Leaning lighthouse emblem (same paths as the site, 60×60 grid)
const FARO = ["M22 52 L26 20 L34 20 L38 52 Z", "M24 20 L36 20 L35 14 L25 14 Z", "M27 14 L27 10 L33 10 L33 14 M30 10 L30 7", "M23.5 32 L36.5 32 M22.6 42 L37.4 42"];

/** Draws the lighthouse emblem with its top-left corner at (x, y) in PDF coords */
export function drawFaro(page: PDFPage, x: number, y: number, size: number, color = C.gold, width = 1.2) {
  const s = size / 60;
  for (const d of FARO) {
    page.drawSvgPath(d, { x, y, scale: s, borderColor: color, borderWidth: width / s, rotate: degrees(-8) });
  }
}

/** Text centred horizontally on cx */
export function centered(page: PDFPage, text: string, cx: number, y: number, font: PDFFont, size: number, color = C.ink) {
  page.drawText(text, { x: cx - font.widthOfTextAtSize(text, size) / 2, y, size, font, color });
}

/** Wraps text into lines that fit `width` */
export function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Crop marks around a trim box (x, y, w, h), drawn outside the bleed */
export function cropMarks(page: PDFPage, x: number, y: number, w: number, h: number, bleed: number) {
  const len = 3 * MM;
  const off = bleed + 0.5 * MM;
  const line = { thickness: 0.3, color: rgb(0, 0, 0) };
  for (const cx of [x, x + w]) {
    page.drawLine({ start: { x: cx, y: y + h + off }, end: { x: cx, y: y + h + off + len }, ...line });
    page.drawLine({ start: { x: cx, y: y - off }, end: { x: cx, y: y - off - len }, ...line });
  }
  for (const cy of [y, y + h]) {
    page.drawLine({ start: { x: x - off, y: cy }, end: { x: x - off - len, y: cy }, ...line });
    page.drawLine({ start: { x: x + w + off, y: cy }, end: { x: x + w + off + len, y: cy }, ...line });
  }
}
