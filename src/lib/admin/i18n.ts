import { createTranslator } from "next-intl";
import messages from "../../../messages/admin.es.json";

/*
 * The panel is Spanish-only and lives outside the [locale] routes, so its
 * strings are a separate catalog (never shipped to the public site).
 */
export const adminMessages = messages;

/** Server-side translator for the panel: adminT("businesses.title") */
export const adminT = createTranslator({ locale: "es", messages, namespace: "admin" });

/** Same as adminT for keys built at runtime (e.g. `settings.${k}`) */
export const adminTKey = (key: string) => adminT(key as Parameters<typeof adminT>[0]);
