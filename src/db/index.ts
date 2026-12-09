import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Reuse one pool across dev hot reloads
const globalForDb = globalThis as unknown as { pmvSql?: ReturnType<typeof postgres> };

// Use Supabase's session pooler (port 5432). The transaction pooler (6543)
// mishandles queries pipelined on one connection, which postgres-js does when
// several run at once, and they hang. prepare:false keeps either pooler working.
// The pooler and the network in between drop idle connections without telling
// the client, and a query sent down a dead socket hangs (and every query queued
// behind it). So idle connections close early, all of them are recycled, and a
// connection attempt that gets no answer fails fast instead of waiting forever.
// During `next build` every worker opens its own pool: one connection each is plenty.
const isBuild = process.env.NEXT_PHASE === "phase-production-build";
const client =
  globalForDb.pmvSql ??
  postgres(url, { prepare: false, max: isBuild ? 1 : 5, idle_timeout: 20, max_lifetime: 60 * 30, connect_timeout: 10 });
if (process.env.NODE_ENV !== "production") globalForDb.pmvSql = client;

export const db = drizzle(client, { schema });
export { schema };
