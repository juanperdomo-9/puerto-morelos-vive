import { requireAdmin } from "@/lib/auth/session";
import { batchCards, batchPdf } from "@/lib/admin/batch-files";
import { slugify } from "@/lib/slug";

/** Print-ready PDF with every card of the batch */
export async function GET(_: Request, { params }: RouteContext<"/admin/lotes/[id]/pdf">) {
  await requireAdmin();
  const { id } = await params;
  const data = /^[0-9a-f-]{36}$/i.test(id) ? await batchCards(id) : null;
  if (!data) return new Response("Not found", { status: 404 });

  const bytes = await batchPdf(data.list, data.batch.label);
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="pmv-${slugify(data.batch.label) || "lote"}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
