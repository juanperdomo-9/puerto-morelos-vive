"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger, SplitText, prefersReducedMotion } from "@/lib/gsap";
import { PRELOADED_EVENT } from "./Preloader";

type Done = (el: Element) => void;

/**
 * Wires declarative motion attributes, so server components only need
 * data-* attributes (no client JS of their own). Rendered inside each
 * page (via PageTransition) so it runs only after that page's markup has
 * hydrated — touching the DOM earlier causes hydration mismatches.
 *
 *  data-split          heading revealed word by word from a line mask
 *  data-split-lcp      hero title: skips the word reveal when the intro plays
 *  data-reveal         block fades/rises in when it enters the viewport
 *  data-reveal-delay   optional delay in seconds
 *  data-speed          parallax layer (e.g. "0.2" slower, "-0.3" faster)
 *  data-ink-reveal     element is uncovered left→right as you scroll past
 *  data-count          number rolls up to this value when visible
 *
 * On phones the first screen is left as painted (no entry animation, so
 * it shows before scripts finish on slow devices) and parallax is off.
 */
export function MotionManager() {
  useEffect(() => {
    // Elements revealed by this run, so cleanup can hand them back
    const touched: Element[] = [];
    const done: Done = (el) => {
      el.classList.add("is-revealed");
      touched.push(el);
    };
    const ctx = gsap.context(() => {});
    const start = () => ctx.add(() => setup(prefersReducedMotion(), done));

    // While the intro plays, hold the page reveals until it lifts
    if (document.documentElement.classList.contains("is-preloading")) {
      window.addEventListener(PRELOADED_EVENT, start, { once: true });
    } else {
      start();
    }

    // Phones render .cv-phone sections lazily (content-visibility): when one
    // renders and its height changes, every trigger below it moved, so re-measure
    let frame = 0;
    const deferred = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    if (matchMedia("(max-width: 767px)").matches) document.querySelectorAll(".cv-phone").forEach((el) => deferred.observe(el));

    return () => {
      deferred.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener(PRELOADED_EVENT, start);
      ctx.revert();
      // Re-arm reveals so a re-run (e.g. React Strict Mode) animates again
      touched.forEach((el) => el.classList.remove("is-revealed"));
    };
  }, []);

  return null;
}

const isPhone = () => matchMedia("(max-width: 767px)").matches;

/** On phones, anything already on screen at load stays as painted */
const onFirstScreen = (el: Element) => isPhone() && el.getBoundingClientRect().top < innerHeight;

function setup(reduce: boolean, done: Done) {
  splitHeadings(reduce, done);
  revealBlocks(reduce, done);
  if (reduce) return;
  if (!isPhone()) parallax();
  inkReveal();
  counters();
}

function splitHeadings(reduce: boolean, done: Done) {
  // The intro's lifting sheet already reveals the hero title (kept painted for LCP)
  const introPlayed = !document.documentElement.classList.contains("no-preload");
  document.querySelectorAll<HTMLElement>("[data-split]:not(.is-revealed)").forEach((el) => {
    if (reduce || onFirstScreen(el) || (introPlayed && el.hasAttribute("data-split-lcp"))) return done(el);
    SplitText.create(el, {
      type: "words,lines",
      mask: "lines",
      linesClass: "split-mask",
      aria: "auto",
      autoSplit: true,
      onSplit(self) {
        done(el);
        return gsap.from(self.words, {
          yPercent: 115,
          rotate: 4,
          duration: 1,
          ease: "expo.out",
          stagger: 0.06,
          delay: Number(el.dataset.revealDelay ?? 0),
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      },
    });
  });
}

// Batched so neighbours entering together stagger together
function revealBlocks(reduce: boolean, done: Done) {
  const all = gsap.utils.toArray<HTMLElement>("[data-reveal]:not(.is-revealed)");
  if (reduce) return all.forEach(done);

  const blocks = all.filter((el) => !onFirstScreen(el));
  all.filter(onFirstScreen).forEach(done);
  // Phones don't pre-hide in CSS, so hide what still has to come in
  if (isPhone()) gsap.set(blocks, { opacity: 0 });

  ScrollTrigger.batch(blocks, {
    start: "top 90%",
    once: true,
    onEnter: (batch) => {
      batch.forEach(done);
      gsap.fromTo(
        batch,
        { opacity: 0, y: 40, rotate: (i: number) => (i % 2 ? 0.6 : -0.6) },
        {
          opacity: 1,
          y: 0,
          rotate: 0,
          duration: 1,
          ease: "expo.out",
          stagger: 0.09,
          delay: (_: number, el: HTMLElement) => Number(el.dataset.revealDelay ?? 0),
        },
      );
    },
  });
}

function parallax() {
  gsap.utils.toArray<HTMLElement>("[data-speed]").forEach((el) => {
    gsap.to(el, {
      yPercent: Number(el.dataset.speed) * -60,
      ease: "none",
      scrollTrigger: { trigger: el.parentElement ?? el, start: "top bottom", end: "bottom top", scrub: true },
    });
  });
}

function inkReveal() {
  gsap.utils.toArray<HTMLElement>("[data-ink-reveal]").forEach((el) => {
    gsap.fromTo(
      el,
      { clipPath: "inset(0 100% 0 0)" },
      {
        clipPath: "inset(0 0% 0 0)",
        ease: "none",
        scrollTrigger: { trigger: el, start: "top 95%", end: "bottom 60%", scrub: 0.6 },
      },
    );
  });
}

function counters() {
  gsap.utils.toArray<HTMLElement>("[data-count]").forEach((el) => {
    const target = Number(el.dataset.count);
    const pad = Number(el.dataset.countPad ?? 0);
    const n = { v: 0 };
    gsap.to(n, {
      v: target,
      duration: 1.6,
      ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
      onUpdate: () => {
        el.textContent = String(Math.round(n.v)).padStart(pad, "0");
      },
    });
  });
}
