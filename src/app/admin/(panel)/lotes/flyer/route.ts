import { requireAdmin } from "@/lib/auth/session";
import { hotelFlyerPdf } from "@/lib/print/flyer";

/** A5 hotel flyer (ES front / EN back), always with the current price and perks */
export async function GET() {
  await requireAdmin();
  const bytes = await hotelFlyerPdf();
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="pmv-flyer-hoteles.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
