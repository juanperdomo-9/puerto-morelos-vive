import { adminT } from "@/lib/admin/i18n";
import { dashboardStats } from "@/lib/admin/data";
import { requireAdmin } from "@/lib/auth/session";
import { PageHeader, Panel } from "@/components/admin/ui";

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });

export default async function AdminHome() {
  const admin = await requireAdmin();
  const s = await dashboardStats();
  const max = Math.max(1, ...s.byBusiness.map((b) => b.n));

  const tiles = [
    { label: adminT("home.stats.activeCards"), value: s.activeCards },
    { label: adminT("home.stats.sold"), value: s.sold },
    { label: adminT("home.stats.revenue"), value: mxn.format(s.revenueMxn) },
    { label: adminT("home.stats.redemptions"), value: s.redemptions },
    { label: adminT("home.stats.businesses"), value: s.activeBusinesses },
  ];

  return (
    <>
      <PageHeader title={adminT("home.hello", { name: admin.name.split(" ")[0] })} />

      <dl className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-xl border border-ink/12 bg-card p-4">
            <dt className="text-[13px] text-muted">{tile.label}</dt>
            <dd className="mt-1 font-display text-3xl tabular-nums">{tile.value}</dd>
          </div>
        ))}
      </dl>

      <Panel title={adminT("home.byBusiness")}>
        {s.byBusiness.length === 0 ? (
          <p className="text-muted">{adminT("home.empty")}</p>
        ) : (
          <ul className="grid gap-3">
            {s.byBusiness.map((b) => (
              <li key={b.id} className="grid grid-cols-[minmax(120px,200px)_1fr_auto] items-center gap-4 text-[15px]">
                <span className="truncate font-medium">{b.name}</span>
                <span className="h-3 overflow-hidden rounded-full bg-ink/8" aria-hidden="true">
                  <span className="block h-full rounded-full bg-sun" style={{ width: `${(b.n / max) * 100}%` }} />
                </span>
                <span className="font-semibold tabular-nums">{b.n}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
