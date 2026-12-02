import { Faro } from "./icons";

/**
 * Static passport cover. It is the hero "poster": painted immediately,
 * and later replaced in place by the 3D passport once three.js loads.
 */
export function PassportCover({ className, title }: { className?: string; title: string }) {
  return (
    <svg
      viewBox="0 0 300 420"
      className={className}
      // Decorative copies (no title) are hidden from assistive tech
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
    >
      <defs>
        <linearGradient id="pc-leather" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1b2b4f" />
          <stop offset="0.55" stopColor="#14213d" />
          <stop offset="1" stopColor="#0c1528" />
        </linearGradient>
        <linearGradient id="pc-foil" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f9dc85" />
          <stop offset="0.45" stopColor="#d9a62e" />
          <stop offset="0.6" stopColor="#fbe7a6" />
          <stop offset="1" stopColor="#b9871c" />
        </linearGradient>
        <filter id="pc-grain">
          <feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .06 0" />
          <feBlend in="SourceGraphic" mode="screen" />
        </filter>
        <path id="pc-arc" d="M150 200m-72 0a72 72 0 1 1 144 0" />
      </defs>

      {/* Inner pages peeking out */}
      <rect x="14" y="8" width="282" height="408" rx="16" fill="#efe6d4" />
      <rect x="10" y="5" width="282" height="408" rx="16" fill="#f8f2e6" />

      {/* Cover */}
      <rect x="0" y="0" width="286" height="410" rx="16" fill="url(#pc-leather)" filter="url(#pc-grain)" />
      <rect x="0" y="0" width="22" height="410" rx="8" fill="#0b1323" opacity="0.55" />
      <rect x="34" y="16" width="236" height="378" rx="10" fill="none" stroke="url(#pc-foil)" strokeWidth="1" strokeDasharray="3 4" opacity="0.7" />

      <g fill="url(#pc-foil)" fontFamily="var(--font-sans)" textAnchor="middle">
        <text x="152" y="74" fontSize="13" letterSpacing="5" fontWeight="600">PASAPORTE · PASSPORT</text>
        <text x="152" y="338" fontFamily="var(--font-display)" fontSize="27" letterSpacing="0.5">Puerto Morelos</text>
        <text x="152" y="366" fontFamily="var(--font-display)" fontSize="27">Vive!</text>
        <text fontSize="9" letterSpacing="3.6" fontWeight="600">
          <textPath href="#pc-arc" startOffset="50%">RIVIERA MAYA · QUINTANA ROO</textPath>
        </text>
      </g>

      {/* Foil emblem */}
      <g color="#e2b443">
        <circle cx="152" cy="200" r="58" fill="none" stroke="url(#pc-foil)" strokeWidth="2" />
        <circle cx="152" cy="200" r="50" fill="none" stroke="url(#pc-foil)" strokeWidth="0.8" />
        <g stroke="url(#pc-foil)">
          <Faro x={112} y={156} size={80} />
        </g>
      </g>
    </svg>
  );
}
