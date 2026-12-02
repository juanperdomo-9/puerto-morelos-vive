import "server-only";
import { asc, eq } from "drizzle-orm";
import QRCode from "qrcode";
import type { PDFPage } from "pdf-lib";
import { db, schema } from "@/db";
import { getPathname } from "@/i18n/navigation";
import { site } from "@/config/site";
import { brandDoc, C, cropMarks, drawFaro, MM, type Fonts } from "@/lib/print/pdf-kit";

export async function batchCards(batchId: string) {
  const [batch] = await db.select().from(schema.cardBatches).where(eq(schema.cardBatches.id, batchId)).limit(1);
  if (!batch) return null;
  const list = await db
    .select({ code: schema.cards.code, token: schema.cards.token, status: schema.cards.status })
    .from(schema.cards)
    .where(eq(schema.cards.batchId, batchId))
    .orderBy(asc(schema.cards.createdAt));
  return { batch, list };
}

/** The link printed in each QR (Spanish route; the page offers both languages) */
export const cardUrl = (token: string) => site.url + getPathname({ href: { pathname: "/tarjeta/[token]", params: { token } }, locale: "es" });

// Card: 85 × 55 mm trim + 3 mm bleed. Sheet: A4, 2 columns × 4 rows with a
// gutter between cards so each one keeps its own crop marks.
const TRIM_W = 85 * MM;
const TRIM_H = 55 * MM;
const BLEED = 3 * MM;
const CELL_W = TRIM_W + 2 * BLEED;
const CELL_H = TRIM_H + 2 * BLEED;
const COLS = 2;
const ROWS = 4;
const GUTTER = 8 * MM;
const A4 = { w: 210 * MM, h: 297 * MM };
const ORIGIN_X = (A4.w - COLS * CELL_W - (COLS - 1) * GUTTER) / 2;
const ORIGIN_Y = (A4.h - ROWS * CELL_H - (ROWS - 1) * GUTTER) / 2;

/** Bottom-left of the trim box for a grid slot */
function slot(col: number, row: number) {
  return { x: ORIGIN_X + col * (CELL_W + GUTTER) + BLEED, y: A4.h - ORIGIN_Y - (row + 1) * CELL_H - row * GUTTER + BLEED };
}

/** Front: navy leather with the gold emblem and wordmark (same on every card) */
function drawFront(page: PDFPage, f: Fonts, x: number, y: number) {
  page.drawRectangle({ x: x - BLEED, y: y - BLEED, width: CELL_W, height: CELL_H, color: C.ink });
  page.drawRectangle({ x: x - BLEED, y: y - BLEED, width: 7 * MM + BLEED, height: CELL_H, color: C.inkDeep });
  page.drawRectangle({ x: x + 10 * MM, y: y + 4 * MM, width: TRIM_W - 14 * MM, height: TRIM_H - 8 * MM, borderColor: C.gold, borderWidth: 0.5, borderDashArray: [2, 2.6], borderOpacity: 0.8 });

  // Emblem
  const cx = x + 28 * MM;
  const cy = y + TRIM_H / 2;
  page.drawCircle({ x: cx, y: cy, size: 12 * MM, borderColor: C.gold, borderWidth: 1 });
  page.drawCircle({ x: cx, y: cy, size: 10.4 * MM, borderColor: C.gold, borderWidth: 0.4 });
  drawFaro(page, cx - 8.5 * MM, cy + 9.5 * MM, 17 * MM, C.gold, 1.1);

  // Wordmark
  const tx = x + 44 * MM;
  page.drawText("PASAPORTE · PASSPORT", { x: tx, y: y + TRIM_H - 15 * MM, size: 5.5, font: f.bold, color: C.gold });
  page.drawText("Puerto Morelos", { x: tx, y: y + TRIM_H / 2 + 1 * MM, size: 12, font: f.display, color: C.gold });
  page.drawText("Vive!", { x: tx, y: y + TRIM_H / 2 - 5 * MM, size: 12, font: f.display, color: C.gold });
  page.drawText("RIVIERA MAYA", { x: tx, y: y + 12 * MM, size: 5.5, font: f.bold, color: C.gold });
}

/** Back: the card's own QR, short bilingual instructions and its code */
async function drawBack(page: PDFPage, f: Fonts, x: number, y: number, card: { code: string; token: string }, pdf: Awaited<ReturnType<typeof brandDoc>>["pdf"]) {
  page.drawRectangle({ x: x - BLEED, y: y - BLEED, width: CELL_W, height: CELL_H, color: C.paper });
  page.drawRectangle({ x: x + TRIM_W - 4 * MM, y: y - BLEED, width: 4 * MM + BLEED, height: CELL_H, color: C.ink });

  const qr = await pdf.embedPng(await QRCode.toBuffer(cardUrl(card.token), { errorCorrectionLevel: "M", margin: 1, width: 600, color: { dark: "#14213dff", light: "#ffffffff" } }));
  const q = 36 * MM;
  page.drawRectangle({ x: x + 5 * MM - 1, y: y + (TRIM_H - q) / 2 - 1, width: q + 2, height: q + 2, color: C.white });
  page.drawImage(qr, { x: x + 5 * MM, y: y + (TRIM_H - q) / 2, width: q, height: q });

  const tx = x + 45 * MM;
  page.drawText("Tu pasaporte", { x: tx, y: y + TRIM_H - 12 * MM, size: 12, font: f.display, color: C.ink });
  page.drawText("Escanéame para activarlo", { x: tx, y: y + TRIM_H - 18 * MM, size: 6.5, font: f.regular, color: C.ink });
  page.drawText("Your passport — scan to activate", { x: tx, y: y + TRIM_H - 22 * MM, size: 6.5, font: f.italic, color: C.ink });
  page.drawText("Beneficios en restaurantes", { x: tx, y: y + TRIM_H - 29 * MM, size: 5.5, font: f.regular, color: C.muted });
  page.drawText("de la Riviera Maya", { x: tx, y: y + TRIM_H - 32 * MM, size: 5.5, font: f.regular, color: C.muted });
  page.drawText(card.code, { x: tx, y: y + 6 * MM, size: 8.5, font: f.mono, color: C.coral });
}

/**
 * Print-ready PDF for a batch, for double-sided printing on A4:
 * odd pages are fronts, even pages the matching backs (columns mirrored
 * so they line up when the sheet is flipped on its long edge).
 * 85 × 55 mm cards with 3 mm bleed and crop marks, 8 per sheet.
 */
export async function batchPdf(cards: { code: string; token: string }[], label: string) {
  const { pdf, fonts } = await brandDoc(`Puerto Morelos Vive! · ${label}`);
  const perSheet = COLS * ROWS;

  for (let start = 0; start < cards.length; start += perSheet) {
    const group = cards.slice(start, start + perSheet);
    const front = pdf.addPage([A4.w, A4.h]);
    const back = pdf.addPage([A4.w, A4.h]);

    for (const [i, card] of group.entries()) {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const f = slot(col, row);
      drawFront(front, fonts, f.x, f.y);
      cropMarks(front, f.x, f.y, TRIM_W, TRIM_H, BLEED);
      const b = slot(COLS - 1 - col, row); // mirrored for long-edge duplex
      await drawBack(back, fonts, b.x, b.y, card, pdf);
      cropMarks(back, b.x, b.y, TRIM_W, TRIM_H, BLEED);
    }
  }
  return pdf.save();
}
