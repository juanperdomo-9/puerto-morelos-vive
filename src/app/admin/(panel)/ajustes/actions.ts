"use server";

import { revalidatePath, updateTag } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { fieldErrors, type ActionState } from "@/lib/admin/action-state";
import { adminT } from "@/lib/admin/i18n";
import { emblems } from "@/components/graphics/icons";
import { SLUG_RE, slugify } from "@/lib/slug";

const req = () => adminT("common.required");
const bad = () => adminT("common.invalid");
const saved = (): ActionState => ({ ok: true, message: adminT("common.saved") });
const str = (form: FormData, ...keys: string[]) => Object.fromEntries(keys.map((k) => [k, String(form.get(k) ?? "")]));

function refresh() {
  updateTag("catalog");
  revalidatePath("/admin/ajustes");
}

// ------------------------------------------------------- price & contact

const General = z.object({
  cardPriceMxn: z.coerce.number({ error: bad() }).int(bad()).min(1, bad()).max(100000, bad()),
  cardPriceUsd: z.coerce.number({ error: bad() }).int(bad()).min(1, bad()).max(10000, bad()),
  contactName: z.string().trim().min(1, req()).max(80, bad()),
  contactWhatsapp: z
    .string()
    .transform((s) => s.replace(/\D/g, ""))
    .refine((s) => s === "" || (s.length >= 10 && s.length <= 15), bad()),
});

export async function saveGeneral(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = General.safeParse(str(form, "cardPriceMxn", "cardPriceUsd", "contactName", "contactWhatsapp"));
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));
  const { cardPriceMxn, cardPriceUsd, contactName, contactWhatsapp } = parsed.data;

  const rows = [
    { key: "card_price_mxn", value: cardPriceMxn },
    { key: "card_price_usd", value: cardPriceUsd },
    { key: "contact", value: { name: contactName, whatsapp: contactWhatsapp } },
  ];
  for (const row of rows) {
    await db.insert(schema.settings).values(row).onConflictDoUpdate({ target: schema.settings.key, set: { value: row.value } });
  }
  refresh();
  return saved();
}

// ------------------------------------------------------ towns & categories

const Named = z.object({
  nameEs: z.string().trim().min(1, req()).max(60, bad()),
  nameEn: z.string().trim().min(1, req()).max(60, bad()),
  slug: z.string().trim().toLowerCase().refine((s) => s === "" || SLUG_RE.test(s), bad()),
});

export async function saveCity(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = Named.safeParse(str(form, "nameEs", "nameEn", "slug"));
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));
  const { nameEs, nameEn } = parsed.data;
  const slug = parsed.data.slug || slugify(nameEs);

  const [clash] = await db
    .select({ id: schema.cities.id })
    .from(schema.cities)
    .where(and(eq(schema.cities.slug, slug), id ? ne(schema.cities.id, id) : undefined));
  if (clash) return { ok: false, message: adminT("common.formErrors"), errors: { slug: bad() } };

  if (id) await db.update(schema.cities).set({ nameEs, nameEn, slug }).where(eq(schema.cities.id, id));
  else await db.insert(schema.cities).values({ nameEs, nameEn, slug, sort: 100 });
  refresh();
  return saved();
}

const Category = Named.extend({
  iconKey: z.enum(Object.keys(emblems) as [keyof typeof emblems, ...(keyof typeof emblems)[]], { error: bad() }),
});

export async function saveCategory(id: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = Category.safeParse(str(form, "nameEs", "nameEn", "slug", "iconKey"));
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));
  const { nameEs, nameEn, iconKey } = parsed.data;
  const slug = parsed.data.slug || slugify(nameEs);

  const [clash] = await db
    .select({ id: schema.categories.id })
    .from(schema.categories)
    .where(and(eq(schema.categories.slug, slug), id ? ne(schema.categories.id, id) : undefined));
  if (clash) return { ok: false, message: adminT("common.formErrors"), errors: { slug: bad() } };

  if (id) await db.update(schema.categories).set({ nameEs, nameEn, slug, iconKey }).where(eq(schema.categories.id, id));
  else await db.insert(schema.categories).values({ nameEs, nameEn, slug, iconKey, sort: 100 });
  refresh();
  return saved();
}

// ----------------------------------------------------------------- team

const Member = z.object({
  name: z.string().trim().min(1, req()).max(80, bad()),
  email: z.string().trim().toLowerCase().email(bad()),
  password: z.string().min(10, adminT("settings.passwordShort")),
});

export async function addAdmin(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const parsed = Member.safeParse(str(form, "name", "email", "password"));
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));
  const { name, email, password } = parsed.data;

  const [exists] = await db.select({ id: schema.admins.id }).from(schema.admins).where(eq(schema.admins.email, email));
  if (exists) return { ok: false, message: adminT("common.formErrors"), errors: { email: adminT("settings.emailTaken") } };

  await db.insert(schema.admins).values({ name, email, passwordHash: await hashPassword(password) });
  revalidatePath("/admin/ajustes");
  return saved();
}

/** Revokes or restores panel access. Nobody can lock themselves out. */
export async function toggleAdmin(id: string) {
  const me = await requireAdmin();
  if (me.id === id) return;
  const [row] = await db.select({ active: schema.admins.active }).from(schema.admins).where(eq(schema.admins.id, id));
  if (!row) return;
  await db.update(schema.admins).set({ active: !row.active }).where(eq(schema.admins.id, id));
  revalidatePath("/admin/ajustes");
}

const PasswordChange = z.object({
  current: z.string().min(1, req()),
  next: z.string().min(10, adminT("settings.passwordShort")),
});

export async function changeMyPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const me = await requireAdmin();
  const parsed = PasswordChange.safeParse(str(form, "current", "next"));
  if (!parsed.success) return fieldErrors(parsed.error, adminT("common.formErrors"));

  const [row] = await db.select({ hash: schema.admins.passwordHash }).from(schema.admins).where(eq(schema.admins.id, me.id));
  if (!row || !(await verifyPassword(parsed.data.current, row.hash))) {
    return { ok: false, message: adminT("common.formErrors"), errors: { current: adminT("settings.wrongPassword") } };
  }
  await db.update(schema.admins).set({ passwordHash: await hashPassword(parsed.data.next) }).where(eq(schema.admins.id, me.id));
  return { ok: true, message: adminT("settings.passwordChanged") };
}
