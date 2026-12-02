import { isMock } from "@/lib/mercadopago";

/**
 * Local stand-in for Mercado Pago's checkout (MP_MOCK=1, localhost only).
 * Lets the team test approve / pending / reject without real credentials.
 */
export async function GET(request: Request) {
  if (!isMock()) return new Response("Not found", { status: 404 });
  const url = new URL(request.url);
  const order = url.searchParams.get("order") ?? "";
  const back = url.searchParams.get("back") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(order) || !back.startsWith(url.origin)) return new Response("Bad request", { status: 400 });

  const link = (status: "approved" | "pending" | "rejected", path: "ok" | "pending" | "failed") =>
    `${back}/${path}?order=${order}&payment_id=mock-${order}-${status}&status=${status}`;

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Simulador de Mercado Pago</title>
<style>body{font-family:system-ui,sans-serif;background:#eef2f7;margin:0;display:grid;place-items:center;min-height:100svh}
main{background:#fff;border-radius:14px;padding:28px;max-width:380px;box-shadow:0 10px 30px rgba(0,0,0,.08)}
h1{font-size:20px;margin:0 0 6px}p{color:#555;margin:0 0 20px;font-size:14px}
a{display:block;text-align:center;padding:14px;border-radius:8px;text-decoration:none;font-weight:600;margin-top:10px}
.ok{background:#009ee3;color:#fff}.pending{background:#fff4d6;color:#7a5b00}.failed{background:#fde2e1;color:#9b1c1c}
small{display:block;margin-top:18px;color:#888;font-size:12px}</style></head>
<body><main><h1>Simulador de Mercado Pago</h1><p>Solo existe en desarrollo local. Elige cómo termina el pago:</p>
<a class="ok" href="${link("approved", "ok")}">Pago aprobado</a>
<a class="pending" href="${link("pending", "pending")}">Pago pendiente (efectivo / OXXO)</a>
<a class="failed" href="${link("rejected", "failed")}">Pago rechazado</a>
<small>Pedido ${order}</small></main></body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
