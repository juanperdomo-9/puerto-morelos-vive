/**
 * Line-drawn emblems used inside stamps. Each one is a <g> drawn on a
 * 60×60 grid with currentColor, so it can be nested in any SVG.
 */
type EmblemProps = { x?: number; y?: number; size?: number };

function Emblem({ x = 0, y = 0, size = 60, children }: EmblemProps & { children: React.ReactNode }) {
  const s = size / 60;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s})`}
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4 / Math.max(s, 0.6)}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </g>
  );
}

/** Puerto Morelos' leaning lighthouse */
export function Faro(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <g transform="rotate(8 30 50)">
        <path d="M22 52 26 20h8l4 32z" />
        <path d="M24 20h12l-1-6H25z" />
        <path d="M27 14v-4h6v4M30 10V7" />
        <path d="M23.5 32h13M22.6 42h14.8" />
      </g>
    </Emblem>
  );
}

/** Caribbean waves — Cancún */
export function Ola(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <path d="M8 26c6-6 10-6 16 0s10 6 16 0 10-6 14-2" />
      <path d="M8 38c6-6 10-6 16 0s10 6 16 0 10-6 14-2" />
    </Emblem>
  );
}

/** Palm — Playa del Carmen */
export function Palma(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <path d="M30 54c0-14 2-24 4-32" />
      <path d="M34 22c-6-8-16-8-22-4M34 22c4-9 14-12 20-8M34 22c-2-8-8-13-14-14M34 22c8-4 16-1 18 5M34 22c-8 0-15 5-17 11" />
    </Emblem>
  );
}

/** Mayan pyramid — Tulum */
export function Piramide(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <path d="M8 50h44L44 40H16zM16 40l4-10h20l4 10M20 30l3-9h14l3 9M26 21v-6h8v6" />
    </Emblem>
  );
}

/** Plate with fork and knife — restaurants */
export function Plato(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <circle cx="30" cy="32" r="14" />
      <circle cx="30" cy="32" r="8" />
      <path d="M8 16v10a3 3 0 0 0 3 3v19M8 16v8M11 16v8M14 16v8" />
      <path d="M50 48V16c-4 2-5 8-5 14h5" />
    </Emblem>
  );
}

/** Steaming cup — cafés */
export function Taza(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <path d="M14 26h26v10a12 12 0 0 1-12 12h-2a12 12 0 0 1-12-12z" />
      <path d="M40 30h3a5 5 0 0 1 0 10h-4M10 52h36" />
      <path d="M22 18c-2-3 2-5 0-8M30 18c-2-3 2-5 0-8" />
    </Emblem>
  );
}

/** Cocktail glass — bars */
export function Copa(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <path d="M14 14h32L30 32zM30 32v16M20 50h20" />
      <path d="M38 10l6-4M41 14a4 4 0 1 0 0-.1" />
    </Emblem>
  );
}

/** Compass rose — tours */
export function Brujula(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <circle cx="30" cy="30" r="20" />
      <path d="M30 14l5 16-5 16-5-16zM14 30h4M42 30h4M30 10v2" />
    </Emblem>
  );
}

/** Lotus — wellness */
export function Loto(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <path d="M30 46c-6-6-6-18 0-26 6 8 6 20 0 26z" />
      <path d="M30 46c-10-2-16-10-16-18 8 0 14 6 16 12M30 46c10-2 16-10 16-18-8 0-14 6-16 12" />
      <path d="M12 48h36" />
    </Emblem>
  );
}

/** Woven bag — shops */
export function Bolsa(p: EmblemProps) {
  return (
    <Emblem {...p}>
      <path d="M14 24h32l-3 24H17z" />
      <path d="M23 24v-4a7 7 0 0 1 14 0v4M18 32h24M19 40h22" />
    </Emblem>
  );
}

export const emblems = {
  faro: Faro,
  ola: Ola,
  palma: Palma,
  piramide: Piramide,
  plato: Plato,
  taza: Taza,
  copa: Copa,
  brujula: Brujula,
  loto: Loto,
  bolsa: Bolsa,
};
export type EmblemName = keyof typeof emblems;
