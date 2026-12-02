"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/gsap";
import type { PassportInput } from "@/components/three/Passport3D";
import { PassportTilt } from "./PassportTilt";

// three.js only downloads when we decide to show the 3D passport
const Passport3D = dynamic(() => import("@/components/three/Passport3D"), { ssr: false });

/** Decide once whether this device should get the 3D passport, and how heavy */
function capability(): "off" | "lite" | "full" {
  // Phones keep the illustrated poster: no three.js download on mobile data
  if (prefersReducedMotion() || matchMedia("(max-width: 767px)").matches) return "off";
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  if (nav.connection?.saveData) return "off";
  if ((nav.hardwareConcurrency ?? 4) <= 2 || (nav.deviceMemory ?? 4) <= 2) return "off";
  try {
    if (!document.createElement("canvas").getContext("webgl2")) return "off";
  } catch {
    return "off";
  }
  return matchMedia("(pointer: coarse)").matches ? "lite" : "full";
}

/**
 * Static passport poster first (it is the LCP and paints instantly); once
 * the browser is idle, the 3D passport loads on top and the poster fades.
 */
export function HeroPassport({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<"off" | "lite" | "full">("off");
  const [ready, setReady] = useState(false);
  const input = useRef<PassportInput>({ pointer: { x: 0, y: 0 }, open: 0 });

  // Load the 3D on the visitor's first interaction (then when the browser
  // is idle), so its download and setup never compete with the first paint.
  useEffect(() => {
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "scroll"] as const;
    let idleId = 0;
    const start = () => {
      events.forEach((e) => window.removeEventListener(e, start));
      const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 200));
      idleId = idle(() => setMode(capability()), { timeout: 1500 }) as number;
    };
    events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
    return () => {
      events.forEach((e) => window.removeEventListener(e, start));
      (window.cancelIdleCallback ?? window.clearTimeout)(idleId);
    };
  }, []);

  // Feed pointer (or device tilt on phones) and scroll into the scene
  useEffect(() => {
    if (mode === "off") return;
    const onMove = (e: PointerEvent) => {
      input.current.pointer = { x: e.clientX / innerWidth - 0.5, y: e.clientY / innerHeight - 0.5 };
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      input.current.pointer = { x: Math.max(-0.5, Math.min(0.5, e.gamma / 60)), y: Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 90)) };
    };
    const onScroll = () => {
      input.current.open = Math.min(1, Math.max(0, scrollY / (innerHeight * 0.7)));
    };
    onScroll();
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("deviceorientation", onTilt, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("scroll", onScroll);
    };
  }, [mode]);

  return (
    <div className="relative">
      <div className={`transition-opacity duration-700 ${ready ? "opacity-0" : "opacity-100"}`}>
        {/* The poster keeps the accessible description even after it fades */}
        <PassportTilt>{children}</PassportTilt>
      </div>
      {mode !== "off" && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-x-[45%] -inset-y-[22%] transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        >
          <Passport3D input={input} lite={mode === "lite"} onReady={() => setReady(true)} />
        </div>
      )}
    </div>
  );
}
