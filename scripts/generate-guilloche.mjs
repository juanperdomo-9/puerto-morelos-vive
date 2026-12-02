// Generates public/graphics/guilloche.svg: a banknote/passport-style security
// rosette (three overlapping hypotrochoids). Run: node scripts/generate-guilloche.mjs
import { writeFileSync } from "node:fs";

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

function rosette(R, r, d) {
  const turns = r / gcd(R, r);
  const steps = 160 * turns;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2 * turns;
    const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    pts.push(`${Math.round(x + 200)} ${Math.round(y + 200)}`);
  }
  return `M${pts.join("L")}`;
}

const paths = [rosette(150, 26, 60), rosette(120, 22, 70), rosette(170, 34, 22)]
  .map((d) => `<path d="${d}"/>`)
  .join("");

writeFileSync(
  new URL("../public/graphics/guilloche.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><g fill="none" stroke="#000" stroke-width="0.6">${paths}</g></svg>\n`,
);
