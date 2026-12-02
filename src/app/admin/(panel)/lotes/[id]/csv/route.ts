import { requireAdmin } from "@/lib/auth/session";
import { batchCards, cardUrl } from "@/lib/admin/batch-files";
import { slugify } from "@/lib/slug";

/** Spreadsheet of the batch: code, link and status of each card */
export async function GET(_: Request, { params }: RouteContext<"/admin/lotes/[id]/csv">) {
  await requireAdmin();
  const { id } = await params;
  const data = /^[0-9a-f-]{36}$/i.test(id) ? await batchCards(id) : null;
  if (!data) return new Response("Not found", { status: 404 });

  const rows = [["codigo", "link", "estado"], ...data.list.map((c) => [c.code, cardUrl(c.token), c.status])];
  // BOM so Excel opens accents correctly
  const csv = "﻿" + rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pmv-${slugify(data.batch.label) || "lote"}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
