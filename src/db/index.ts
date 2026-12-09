import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Reuse one pool across dev hot reloads
const globalForDb = globalThis as unknown as { pmvPool?: Pool };

// node-postgres sends one query at a time per connection. postgres-js pipelines
// several on one connection, and Supabase's pooler can lose part of that stream:
// the query then hangs for good (builds stuck, the panel stuck on "Cargando…").
// Every query also has a hard deadline, so nothing can hang: it fails and is retried.
// During `next build` every worker opens its own pool: one connection each is plenty.
const isBuild = process.env.NEXT_PHASE === "phase-production-build";
const pool =
  globalForDb.pmvPool ??
  new Pool({
    connectionString: url,
    max: isBuild ? 1 : 5,
    idleTimeoutMillis: 20_000, // the pooler drops idle connections without notice
    maxLifetimeSeconds: 60 * 30,
    connectionTimeoutMillis: 10_000,
    query_timeout: 20_000, // client side: gives up even if the server never answers
    statement_timeout: 15_000, // server side
  });
if (process.env.NODE_ENV !== "production") globalForDb.pmvPool = pool;

export const db = drizzle(pool, { schema });
export { schema };
