import { ImageResponse } from "next/og";

const SIZES = new Set([180, 192, 512]);

/** App icon (passport navy + gold leaning lighthouse) as PNG, for home screens */
export async function GET(_: Request, { params }: RouteContext<"/api/icon/[size]">) {
  const size = Number((await params).size);
  if (!SIZES.has(size)) return new Response("Not found", { status: 404 });

  return new ImageResponse(
    (
      <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", background: "#14213d" }}>
        <svg width={size} height={size} viewBox="0 0 64 64">
          <circle cx="32" cy="32" r="22" fill="none" stroke="#f6c445" strokeWidth="2.2" />
          <g transform="rotate(8 32 50)" fill="none" stroke="#f6c445" strokeWidth="2.4" strokeLinejoin="round">
            <path d="M25 48 28 24h8l3 24z" />
            <path d="M27 24h10l-1-5h-8z" />
            <path d="M30 19v-4h4v4" />
            <path d="M26.4 34h11.2" />
          </g>
        </svg>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=604800, immutable" } },
  );
}
