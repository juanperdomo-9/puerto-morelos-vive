"use client";

import * as THREE from "three";

/*
 * Passport textures drawn on 2D canvases at runtime: nothing to download,
 * and they use the site's own fonts (next/font exposes them as CSS vars).
 * Size ratio matches the 2.0 × 2.8 book (5:7).
 */
const W = 1000;
const H = 1400;

const INK = "#14213d";
const PAPER = "#f5efe3";
const CORAL = "#e0573a";
const REEF = "#1e9aa0";

// Leaning-lighthouse emblem from icons.tsx (60×60 grid)
const FARO = ["M22 52 26 20h8l4 32z", "M24 20h12l-1-6H25z", "M27 14v-4h6v4M30 10V7", "M23.5 32h13M22.6 42h14.8"];

const fontVar = (name: string, fallback: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

let scale = 1;
function canvas() {
  const c = document.createElement("canvas");
  c.width = Math.round(W * scale);
  c.height = Math.round(H * scale);
  const ctx = c.getContext("2d")!;
  ctx.scale(scale, scale);
  return [c, ctx] as const;
}

function toTexture(c: HTMLCanvasElement, color = true) {
  const tex = new THREE.CanvasTexture(c);
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function faro(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, width = 2.4) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 60, size / 60);
  ctx.translate(30, 50);
  ctx.rotate((8 * Math.PI) / 180);
  ctx.translate(-30, -50);
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const d of FARO) ctx.stroke(new Path2D(d));
  ctx.restore();
}

/** Letters laid along a circle, centred on `angle` (radians, 0 = top) */
function arcText(ctx: CanvasRenderingContext2D, text: string, cx: number, cy: number, r: number, angle: number, spread: number) {
  const chars = [...text];
  const step = spread / Math.max(chars.length - 1, 1);
  chars.forEach((ch, i) => {
    const a = angle - spread / 2 + i * step;
    ctx.save();
    ctx.translate(cx + Math.sin(a) * r, cy - Math.cos(a) * r);
    ctx.rotate(a);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
}

/**
 * Leather/paper grain: one small noise tile, repeated as a pattern (a
 * per-pixel pass over the whole texture would block the main thread).
 */
let noiseTile: HTMLCanvasElement | null = null;
function grain(ctx: CanvasRenderingContext2D, alpha: number, light: boolean) {
  if (!noiseTile) {
    noiseTile = document.createElement("canvas");
    noiseTile.width = noiseTile.height = 96;
    const n = noiseTile.getContext("2d")!;
    const img = n.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() * 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    n.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = light ? "soft-light" : "multiply";
  ctx.fillStyle = ctx.createPattern(noiseTile, "repeat")!;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

/**
 * Front cover. In "mask" mode everything gold is white on black, which
 * drives metalness (gold = metal) and roughness (gold = polished).
 */
function drawCover(mask: boolean) {
  const [c, ctx] = canvas();
  const gold = mask ? "#fff" : ctx.createLinearGradient(0, 0, W, H);
  if (gold instanceof CanvasGradient) {
    gold.addColorStop(0, "#f9dc85");
    gold.addColorStop(0.45, "#d9a62e");
    gold.addColorStop(0.6, "#fbe7a6");
    gold.addColorStop(1, "#b9871c");
  }

  if (mask) {
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, W, H);
  } else {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, "#1b2b4f");
    bg.addColorStop(0.55, INK);
    bg.addColorStop(1, "#0c1528");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    grain(ctx, 0.35, true);
    // Spine crease
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(0, 0, 60, H);
  }

  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;

  // Stitched border
  ctx.setLineDash([10, 14]);
  ctx.lineWidth = 3;
  ctx.strokeRect(110, 60, W - 170, H - 120);
  ctx.setLineDash([]);

  const sans = fontVar("--font-instrument", "sans-serif");
  const serif = fontVar("--font-gloock", "serif");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.font = `600 44px ${sans}`;
  ctx.letterSpacing = "16px";
  ctx.fillText("PASAPORTE · PASSPORT", W / 2 + 28, 230);
  ctx.letterSpacing = "0px";

  // Emblem
  const cx = W / 2 + 28;
  const cy = 660;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(cx, cy, 190, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 165, 0, Math.PI * 2);
  ctx.stroke();
  faro(ctx, cx - 130, cy - 140, 260, 2.6);
  ctx.font = `600 30px ${sans}`;
  arcText(ctx, "RIVIERA MAYA · QUINTANA ROO", cx, cy, 235, 0, 2.2);

  ctx.font = `92px ${serif}`;
  ctx.fillText("Puerto Morelos", cx, 1060);
  ctx.fillText("Vive!", cx, 1160);

  return toTexture(c, !mask);
}

/** A circular rubber stamp at an angle, slightly faded like real ink */
function stamp(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot: number, color: string, text: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = 0.82;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = r * 0.06;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = r * 0.025;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `700 ${r * 0.17}px ${fontVar("--font-instrument", "sans-serif")}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  arcText(ctx, text, 0, 0, r * 0.8, 0, Math.PI * 1.85);
  faro(ctx, -r * 0.4, -r * 0.45, r * 0.85, 3);
  ctx.restore();
}

/** First inner page: passport data and a couple of entry stamps */
function drawPage() {
  const [c, ctx] = canvas();
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  grain(ctx, 0.12, false);

  // Faint security rosette
  ctx.strokeStyle = "rgba(30,154,160,0.18)";
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 2000; i++) {
      const t = (i / 2000) * Math.PI * 2 * 13;
      const R = 260 - k * 40;
      const r = 46;
      const d = 90 + k * 20;
      const x = W / 2 + (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
      const y = 760 + (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
  }

  const sans = fontVar("--font-instrument", "sans-serif");
  const serif = fontVar("--font-gloock", "serif");
  ctx.fillStyle = INK;
  ctx.font = `600 34px ${sans}`;
  ctx.letterSpacing = "8px";
  ctx.fillText("Nº PMV-0001", 110, 150);
  ctx.letterSpacing = "0px";
  ctx.font = `96px ${serif}`;
  ctx.fillText("Riviera Maya", 110, 280);

  ctx.strokeStyle = "rgba(20,33,61,0.25)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(110, 360 + i * 70);
    ctx.lineTo(W - 110, 360 + i * 70);
    ctx.stroke();
  }

  stamp(ctx, 330, 1020, 190, -0.3, CORAL, "PUERTO MORELOS · 2026 · ");
  stamp(ctx, 720, 860, 140, 0.25, REEF, "CANCÚN · RIVIERA · ");
  return toTexture(c);
}

/** Inside of the front cover: endpaper with a teal security pattern */
function drawEndpaper() {
  const [c, ctx] = canvas();
  ctx.fillStyle = "#e9e1d0";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(30,154,160,0.35)";
  ctx.lineWidth = 1.4;
  for (let y = -40; y < H + 40; y += 28) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + Math.sin(x / 38 + y / 90) * 12);
    ctx.stroke();
  }
  return toTexture(c);
}

export function createPassportTextures(lite = false) {
  scale = lite ? 0.5 : 0.8;
  return {
    cover: drawCover(false),
    coverMetal: drawCover(true),
    page: drawPage(),
    endpaper: drawEndpaper(),
  };
}
