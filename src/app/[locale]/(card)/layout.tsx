/**
 * The passport lives outside the site chrome: no header, intro, smooth
 * scroll or 3D. It's opened at a restaurant counter, often on mobile data.
 */
export default function CardLayout({ children }: { children: React.ReactNode }) {
  return <main id="main" className="min-h-svh bg-ink">{children}</main>;
}
