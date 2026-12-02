import { ImageResponse } from "next/og";
import { routing } from "@/i18n/routing";

export const alt = "Puerto Morelos Vive!";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const COPY = {
  es: { kicker: "Pasaporte de descuentos · Riviera Maya", line1: "Vive la Riviera", line2: "como local.", line3: "Paga menos." },
  en: { kicker: "Discount passport · Riviera Maya", line1: "Live the Riviera", line2: "like a local.", line3: "Spend less." },
};

/** Loads Gloock from Google Fonts for the headline; falls back to the default font */
async function gloock(text: string) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Gloock&text=${encodeURIComponent(text)}`)).text();
    const url = /src: url\((.+?)\) format\('(opentype|truetype)'\)/.exec(css)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** Social share card: shown when a link to the site is pasted in WhatsApp, Instagram… */
export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const c = COPY[locale === "en" ? "en" : "es"];
  const font = await gloock(`${c.line1}${c.line2}${c.line3}Puerto Morelos Vive!`);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f5efe3", color: "#14213d", padding: 64, position: "relative" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 700 }}>
          <div style={{ fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: "#b8401f", fontWeight: 700 }}>{c.kicker}</div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: font ? "Gloock" : "serif", fontSize: 92, lineHeight: 0.95, marginTop: 28 }}>
            <span>{c.line1}</span>
            <span>{c.line2}</span>
            <span style={{ borderBottom: "18px solid #f6c445", alignSelf: "flex-start", lineHeight: 0.8 }}>{c.line3}</span>
          </div>
        </div>
        {/* Passport */}
        <div
          style={{
            position: "absolute",
            right: 90,
            top: 90,
            width: 300,
            height: 430,
            borderRadius: 18,
            background: "linear-gradient(135deg, #1b2b4f, #0c1528)",
            transform: "rotate(-6deg)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "40px 20px",
            color: "#e2b443",
            boxShadow: "0 40px 60px rgba(20,33,61,.35)",
          }}
        >
          <div style={{ fontSize: 16, letterSpacing: 6 }}>PASAPORTE · PASSPORT</div>
          <svg width="150" height="150" viewBox="0 0 64 64">
            <circle cx="32" cy="32" r="28" fill="none" stroke="#e2b443" strokeWidth="1.6" />
            <g transform="rotate(8 32 50)" fill="none" stroke="#e2b443" strokeWidth="1.8" strokeLinejoin="round">
              <path d="M25 48 28 24h8l3 24z" />
              <path d="M27 24h10l-1-5h-8z" />
              <path d="M30 19v-4h4v4" />
              <path d="M26.4 34h11.2" />
            </g>
          </svg>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", fontFamily: font ? "Gloock" : "serif", fontSize: 34, lineHeight: 1 }}>
            <span>Puerto Morelos</span>
            <span>Vive!</span>
          </div>
        </div>
        {/* Air-mail stripe */}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 16, display: "flex", background: "repeating-linear-gradient(135deg, #e0573a 0 28px, #f5efe3 28px 40px, #1e9aa0 40px 68px, #f5efe3 68px 80px)" }} />
      </div>
    ),
    { ...size, fonts: font ? [{ name: "Gloock", data: font, style: "normal", weight: 400 }] : [] },
  );
}
