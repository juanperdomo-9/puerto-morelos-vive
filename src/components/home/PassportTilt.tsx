"use client";

import { useRef } from "react";
import { gsap, hasFinePointer, prefersReducedMotion, useGSAP } from "@/lib/gsap";

/**
 * Tilts the passport poster toward the pointer and moves its foil glare.
 * Placeholder for the 3D passport (phase 4), which will reuse this slot.
 */
export function PassportTilt({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const el = ref.current;
    if (!el || !hasFinePointer() || prefersReducedMotion()) return;
    const card = el.querySelector<HTMLElement>("[data-tilt]")!;
    const glare = el.querySelector<HTMLElement>("[data-glare]")!;
    const rx = gsap.quickTo(card, "rotationX", { duration: 0.8, ease: "power3" });
    const ry = gsap.quickTo(card, "rotationY", { duration: 0.8, ease: "power3" });
    const gx = gsap.quickTo(glare, "xPercent", { duration: 0.8, ease: "power3" });

    const move = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      ry(nx * 26);
      rx(-ny * 18);
      gx(nx * 120);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, { scope: ref });

  return (
    <div ref={ref} className="passport-enter [perspective:1100px]">
      <div data-tilt className="relative [transform-style:preserve-3d] motion-safe:animate-[float_6s_ease-in-out_infinite]">
        {children}
        {/* Foil glare sliding across the cover */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[16px] mix-blend-soft-light">
          <div data-glare className="absolute -inset-y-10 left-1/4 w-1/3 rotate-12 bg-[linear-gradient(90deg,transparent,rgba(255,240,200,0.55),transparent)]" />
        </div>
      </div>
    </div>
  );
}
