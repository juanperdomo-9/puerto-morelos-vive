import Link from "next/link";

/** Page title row with an optional action on the right */
export function PageHeader({ title, back, action }: { title: string; back?: { href: string; label: string }; action?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back && (
          <Link href={back.href} className="mb-2 inline-block text-sm text-muted hover:text-ink">
            ← {back.label}
          </Link>
        )}
        <h1 className="font-display text-4xl leading-none">{title}</h1>
      </div>
      {action}
    </header>
  );
}

export function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex h-11 items-center rounded-md bg-ink px-5 text-sm font-semibold text-paper transition-colors hover:bg-ink-soft">
      {children}
    </Link>
  );
}

/** White card with a heading, used to group form sections */
export function Panel({ title, description, children }: { title?: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-ink/12 bg-card p-5 lg:p-6">
      {title && <h2 className="text-lg font-semibold">{title}</h2>}
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className={title || description ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

export function StatusPill({ active, labels }: { active: boolean; labels: [string, string] }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        active ? "bg-reef/15 text-reef-deep" : "bg-ink/8 text-muted"
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-reef" : "bg-muted"}`} />
      {active ? labels[0] : labels[1]}
    </span>
  );
}
