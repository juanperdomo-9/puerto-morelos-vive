"use client";

import type Lenis from "lenis";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "@/i18n/navigation";
import { gsap, hasFinePointer, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";

// Tiny external store so any component can reach the Lenis instance
let current: Lenis | null = null;
const listeners = new Set<() => void>();
const setLenis = (l: Lenis | null) => {
  current = l;
  listeners.forEach((fn) => fn());
};
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export const useLenis = () => useSyncExternalStore(subscribe, () => current, () => null);

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger and
 * Lenis share one animation frame. Only for mouse/trackpad: touch devices
 * keep native scrolling and never download Lenis; off for reduced motion.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const first = useRef(true);

  useEffect(() => {
    if (prefersReducedMotion() || !hasFinePointer()) return;

    let lenis: Lenis | null = null;
    let cancelled = false;
    const tick = (time: number) => lenis?.raf(time * 1000);

    import("lenis").then(({ default: Lenis }) => {
      if (cancelled) return;
      lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setLenis(lenis);
    });

    return () => {
      cancelled = true;
      gsap.ticker.remove(tick);
      lenis?.destroy();
      setLenis(null);
    };
  }, []);

  // New page: jump to top and let ScrollTrigger re-measure the layout
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    current?.scrollTo(0, { immediate: true, force: true });
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return children;
}
