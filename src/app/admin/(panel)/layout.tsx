import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/session";
import { adminT } from "@/lib/admin/i18n";
import { Sidebar } from "@/components/admin/Sidebar";
import { logout } from "../login/actions";

/**
 * Everything under the panel needs a signed-in admin. The session is a
 * request-time read, so it streams in behind Suspense (Cache Components).
 */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8 text-muted">{adminT("common.loading")}</p>}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[240px_1fr]">
      <Sidebar adminName={admin.name} logout={logout} />
      <main className="min-w-0 px-4 py-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
