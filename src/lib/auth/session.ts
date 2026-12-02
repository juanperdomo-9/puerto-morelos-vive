import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify, SignJWT } from "jose";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const SESSION_COOKIE = "pmv_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // one week

const key = () => {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(secret);
};

export type Admin = { id: string; name: string; email: string };

/** Signs the session and stores it in an httpOnly cookie scoped to /admin */
export async function startSession(adminId: string) {
  const jwt = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(key());

  (await cookies()).set(SESSION_COOKIE, jwt, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/admin",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: SESSION_COOKIE, path: "/admin" });
}

/**
 * Data Access Layer entry point: the signed-in, still-active admin, or
 * null. Every admin page and action goes through this (or requireAdmin).
 */
export async function getAdmin(): Promise<Admin | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    const [admin] = await db
      .select({ id: schema.admins.id, name: schema.admins.name, email: schema.admins.email })
      .from(schema.admins)
      .where(and(eq(schema.admins.id, payload.sub), eq(schema.admins.active, true)))
      .limit(1);
    return admin ?? null;
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
