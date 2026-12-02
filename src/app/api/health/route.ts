import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * Health check: can the server reach the database right now?
 * Answers with timings and an error code only (never messages, hosts or keys).
 */
export async function GET() {
  await connection(); // always at request time, never prerendered
  const started = Date.now();
  try {
    await Promise.race([
      db.execute(sql`select 1`),
      new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error("timeout"), { code: "HEALTH_TIMEOUT" })), 8000)),
    ]);
    return Response.json({ db: "ok", ms: Date.now() - started }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = (error as { code?: string; cause?: { code?: string } }).cause?.code ?? (error as { code?: string }).code ?? "UNKNOWN";
    return Response.json({ db: "error", code, ms: Date.now() - started }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
