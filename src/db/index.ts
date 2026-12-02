import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Reuse one pool across dev hot reloads
const globalForDb = globalThis as unknown as { pmvSql?: ReturnType<typeof postgres> };

// prepare:false is required by Supabase's transaction pooler (port 6543)
const client = globalForDb.pmvSql ?? postgres(url, { prepare: false, max: 5 });
if (process.env.NODE_ENV !== "production") globalForDb.pmvSql = client;

export const db = drizzle(client, { schema });
export { schema };
