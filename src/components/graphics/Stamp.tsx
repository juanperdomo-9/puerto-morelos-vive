import { emblems, type EmblemName } from "./icons";

type Shape = "circle" | "square" | "diamond" | "double";

// Circumference of the r=45 rim path, minus a hair so the ends don't touch
const RIM_LENGTH = 2 * Math.PI * 45 - 2;

type StampProps = {
  /** Unique within the page: used for the SVG textPath id */
  id: string;
  /** Text that runs around the rim (circle shapes) or across (others) */
  text: string;
  emblem: EmblemName;
  shape?: Shape;
  className?: string;
  style?: React.CSSProperties;
};

/**
 * Rubber-stamp mark. Purely decorative (aria-hidden): any meaning it
 * carries must also be present as real text nearby.
 */
export function Stamp({ id, text, emblem, shape = "circle", className, style }: StampProps) {
  const Emblem = emblems[emblem];
  const rim = `${id}-rim`;
  // Repeat short legends, then stretch them to close the ring exactly
  const rimText = text.length >= 24 ? text : text.repeat(Math.ceil(24 / text.length));
  // Framed shapes show the legend once, without the rim separator
  const label = text.replace(/[\s·]+$/, "");

  return (
    <svg viewBox="0 0 120 120" className={className} style={style} aria-hidden="true" focusable="false">
      {/* Slight roughness so the ink never looks vector-perfect */}
      <defs>
        <filter id={`${id}-ink`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed={id.length} />
          <feDisplacementMap in="SourceGraphic" scale="1.6" />
        </filter>
        <path id={rim} d="M60 60m-45 0a45 45 0 1 1 90 0a45 45 0 1 1-90 0" />
      </defs>
      <g filter={`url(#${id}-ink)`} fill="none" stroke="currentColor">
        {shape === "circle" && (
          <>
            <circle cx="60" cy="60" r="57" strokeWidth="3" />
            <circle cx="60" cy="60" r="34" strokeWidth="1.5" />
          </>
        )}
        {shape === "double" && (
          <>
            <circle cx="60" cy="60" r="57" strokeWidth="3" />
            <circle cx="60" cy="60" r="51" strokeWidth="1" />
            <circle cx="60" cy="60" r="34" strokeWidth="1.5" />
          </>
        )}
        {shape === "square" && <rect x="5" y="5" width="110" height="110" rx="18" strokeWidth="3" />}
        {shape === "diamond" && <path d="M60 4 116 60 60 116 4 60z" strokeWidth="3" />}

        {shape === "circle" || shape === "double" ? (
          <>
            <text fontFamily="var(--font-sans)" fontWeight="700" fontSize={rimText.length > 34 ? 9 : 10.5} fill="currentColor" stroke="none">
              <textPath href={`#${rim}`} textLength={RIM_LENGTH} lengthAdjust="spacing">
                {rimText}
              </textPath>
            </text>
            <Emblem x={38} y={38} size={44} />
          </>
        ) : (
          <>
            <Emblem x={30} y={shape === "diamond" ? 26 : 22} size={shape === "diamond" ? 52 : 60} />
            <text
              x="60"
              y={shape === "diamond" ? 86 : 100}
              textAnchor="middle"
              fontFamily="var(--font-sans)"
              fontWeight="700"
              fontSize="9"
              letterSpacing="1.6"
              fill="currentColor"
              stroke="none"
              // Long names are squeezed to stay inside the frame
              {...(label.length > 11 ? { textLength: shape === "diamond" ? 62 : 90, lengthAdjust: "spacingAndGlyphs" } : {})}
            >
              {label}
            </text>
          </>
        )}
      </g>
    </svg>
  );
}
