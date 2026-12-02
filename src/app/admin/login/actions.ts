"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { verifyPassword } from "@/lib/auth/password";
import { clearAttempts, recordAttempt, tooManyAttempts } from "@/lib/auth/rate-limit";
import { endSession, startSession } from "@/lib/auth/session";
import type { ActionState } from "@/lib/admin/action-state";
import { adminT } from "@/lib/admin/i18n";

const Login = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const WINDOW = 15 * 60 * 1000;

export async function login(_: ActionState, form: FormData): Promise<ActionState> {
  const parsed = Login.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: adminT("login.invalid") };
  const { email, password } = parsed.data;

  const key = `login:${email}`;
  if (tooManyAttempts(key, 8, WINDOW)) return { ok: false, message: adminT("login.throttled") };

  const [admin] = await db.select().from(schema.admins).where(eq(schema.admins.email, email)).limit(1);
  // Same message whether the email exists or not
  const valid = !!admin && admin.active && (await verifyPassword(password, admin.passwordHash));
  if (!valid) {
    recordAttempt(key);
    return { ok: false, message: adminT("login.invalid") };
  }

  clearAttempts(key);
  await db.update(schema.admins).set({ lastLoginAt: new Date() }).where(eq(schema.admins.id, admin.id));
  await startSession(admin.id);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}
