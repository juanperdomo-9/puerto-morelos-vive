"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { gsap } from "@/lib/gsap";
import { useMediaQuery } from "@/lib/useMediaQuery";

type Tag = { text: string; tone: "ink" | "sun" } | null;
type Point = { x: number; y: number; t: number };

const TRAIL_MS = 900; // how long the route stays on the paper
const INK = "20, 33, 61";
const CORAL = "224, 87, 58";
const SUN = "246, 196, 69";

/**
 * "Itinerary" pointer: the native cursor stays, and behind it a dotted
 * travel route is drawn on the page and fades like drying ink. Over
 * elements with a label a luggage tag hangs from the pointer on a string
 * and swings with the pointer's acceleration (damped pendulum).
 * Mouse/trackpad only, never with reduced motion.
 */
export function Cursor() {
  const t = useTranslations("cursor");
  const enabled = useMediaQuery("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
  const canvas = useRef<HTMLCanvasElement>(null);
  const tagEl = useRef<HTMLDivElement>(null);
  const [tag, setTag] = useState<Tag>(null);

  useEffect(() => {
    if (!enabled || !canvas.current || !tagEl.current) return;
    const cv = canvas.current;
    const ctx = cv.getContext("2d")!;
    const hanger = tagEl.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      cv.width = innerWidth * dpr;
      cv.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const points: Point[] = [];
    let color = INK;
    // Pendulum state for the luggage tag
    let angle = 0;
    let velocity = 0;
    let lastX = 0;
    let lastVx = 0;
    let px = -100;
    let py = -100;

    const move = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      points.push({ x: px, y: py, t: performance.now() });
    };

    const over = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      const dark = !!el?.closest("[data-theme='dark']");
      const labelled = el?.closest<HTMLElement>("[data-cursor-label], [data-cursor]");
      const interactive = el?.closest("a, button, [role='button']");
      color = interactive ? (dark ? SUN : CORAL) : dark ? SUN : INK;

      if (!labelled) return setTag(null);
      const label =
        labelled.dataset.cursorLabel ??
        (labelled.dataset.cursor === "view" ? t("view") : labelled.dataset.cursor === "drag" ? `← ${t("drag")} →` : "");
      setTag(label ? { text: label, tone: dark ? "sun" : "ink" } : null);
    };

    const frame = () => {
      const now = performance.now();
      while (points.length && now - points[0].t > TRAIL_MS) points.shift();

      // Dotted route, older dashes fade out
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.lineCap = "round";
      ctx.lineWidth = 2;
      ctx.setLineDash([1, 7]);
      for (let i = 1; i < points.length; i++) {
        const a = points[i - 1];
        const b = points[i];
        const life = 1 - (now - b.t) / TRAIL_MS;
        ctx.strokeStyle = `rgba(${color}, ${(life * 0.85).toFixed(3)})`;
        ctx.lineDashOffset = -i * 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Damped pendulum driven by the pointer's horizontal acceleration
      const vx = px - lastX;
      const ax = vx - lastVx;
      lastX = px;
      lastVx = vx;
      velocity += -0.06 * angle - 0.12 * velocity - ax * 0.9;
      angle = Math.max(-70, Math.min(70, angle + velocity));
      hanger.style.transform = `translate3d(${px}px, ${py + 14}px, 0) rotate(${angle.toFixed(2)}deg)`;
    };

    gsap.ticker.add(frame);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerover", over);
    window.addEventListener("resize", resize);

    return () => {
      gsap.ticker.remove(frame);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("pointerover", over);
      window.removeEventListener("resize", resize);
    };
  }, [enabled, t]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[200]">
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div ref={tagEl} className="luggage-tag" data-on={!!tag} data-tone={tag?.tone ?? "ink"}>
        <span className="luggage-string" />
        <span className="luggage-card">{tag?.text}</span>
      </div>
    </div>
  );
}
