"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import type { CardOffer, CardPlace, CardView } from "@/lib/cards";
import type { RedeemResult } from "@/lib/cards";
import { PassportCover } from "@/components/graphics/PassportCover";
import { Stamp } from "@/components/graphics/Stamp";
import { emblems } from "@/components/graphics/icons";
import { InstallHint } from "./InstallHint";

type Props = {
  view: CardView;
  url: string;
  contactWhatsapp: string;
  verifyPin: (offerId: string, pin: string) => Promise<RedeemResult>;
  redeem: (offerId: string, pin: string) => Promise<RedeemResult>;
};

type Selected = { place: CardPlace; offer: CardOffer };

const noop = () => () => {};

/** "Seen the cover already?" — remembered per passport on this device */
function useCoverSeen(code: string) {
  const key = `pmv-cover-${code}`;
  const seen = useSyncExternalStore(
    noop,
    () => {
      try {
        return localStorage.getItem(key) === "1";
      } catch {
        return true;
      }
    },
    () => false,
  );
  const remember = () => {
    try {
      localStorage.setItem(key, "1");
    } catch {}
  };
  return [seen, remember] as const;
}

/**
 * The digital passport: cover → data page → stamp pages. Every perk is a
 * visa; using one hands the phone to the restaurant (PIN pad, then press
 * and hold to stamp). Fresh stamps show a live clock so a screenshot of an
 * old stamp is easy to spot.
 */
export function Passport({ view, url, contactWhatsapp, verifyPin, redeem }: Props) {
  const t = useTranslations("card");
  const locale = useLocale();
  const [seen, rememberCover] = useCoverSeen(view.code);
  const [opening, setOpening] = useState(false);
  const [opened, setOpened] = useState(false);
  const [city, setCity] = useState<string | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const root = useRef<HTMLDivElement>(null);

  const showCover = !seen && !opened;
  const cities = useMemo(() => [...new Map(view.places.map((p) => [p.city.slug, p.city])).values()], [view.places]);
  const places = view.places.filter((p) => !city || p.city.slug === city);
  const left = view.places.flatMap((p) => p.offers).filter((o) => !o.usedAt).length;
  const date = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", { dateStyle: "medium", timeZone: "America/Cancun" });

  // Holographic band follows the pointer or the phone's tilt
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const set = (x: number, y: number) => {
      el.style.setProperty("--tilt-x", x.toFixed(3));
      el.style.setProperty("--tilt-y", y.toFixed(3));
    };
    const move = (e: PointerEvent) => set(e.clientX / innerWidth, e.clientY / innerHeight);
    const tilt = (e: DeviceOrientationEvent) => e.gamma != null && e.beta != null && set((e.gamma + 45) / 90, (e.beta - 20) / 70);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("deviceorientation", tilt, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("deviceorientation", tilt);
    };
  }, []);

  const openCover = () => {
    setOpening(true);
    rememberCover();
    setTimeout(() => setOpened(true), 650);
  };

  const initials = view.holderName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

  return (
    <div ref={root} className="passport-app mx-auto min-h-svh max-w-[520px] pb-16 text-ink">
      {/* ------------------------------------------------------- Cover */}
      {showCover && (
        <button
          type="button"
          onClick={openCover}
          className="fixed inset-0 z-40 grid place-items-center bg-ink [perspective:1200px]"
        >
          <div className={`cover-hinge w-[min(72vw,300px)] origin-left ${opening ? "is-opening" : ""}`}>
            <PassportCover className="w-full drop-shadow-[0_40px_60px_rgb(0_0_0/0.5)]" title="" />
          </div>
          <span className="cover-hint absolute bottom-10 text-sm tracking-widest text-sun uppercase">{t("coverHint")}</span>
        </button>
      )}

      {/* --------------------------------------------------- Data page */}
      <section className="px-4 pt-6">
        <div className="relative overflow-hidden rounded-[22px] bg-paper p-5 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.6)]">
          <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 bg-reef [mask:url(/graphics/guilloche.svg)_center/contain_no-repeat] opacity-15" />
          <p className="eyebrow text-coral-deep">
            {t("passport")} · Puerto Morelos Vive!
          </p>
          <div className="mt-4 flex items-center gap-4">
            <div aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-ink font-display text-2xl text-sun">
              {initials || "★"}
            </div>
            <div className="min-w-0">
              <p className="text-[12px] text-muted">{t("holder")}</p>
              <h1 className="truncate font-display text-[28px] leading-none">{view.holderName}</h1>
              <p className="mt-1 font-semibold tracking-wider">
                <span className="sr-only">{t("number")} </span>
                {view.code}
              </p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted">{t("zone")}</dt>
              <dd className="font-semibold">{t("zoneValue")}</dd>
            </div>
            <div>
              <dt className="text-muted">{t("expires")}</dt>
              <dd className="font-semibold">{t("expiresValue")}</dd>
            </div>
          </dl>

          {/* Holographic security band (also makes screenshots look "dead") */}
          <div aria-hidden="true" className="holo-band mt-5 h-3 rounded-full" />

          <div className="mt-5">
            <p className="font-semibold">{t("saved", { saved: view.savedUsd, total: view.totalUsd })}</p>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
              <div className="ink-fill h-full rounded-full bg-coral" style={{ width: `${view.totalUsd ? (view.savedUsd / view.totalUsd) * 100 : 0}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted">{t("left", { count: left })}</p>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------- Stamp pages */}
      <section className="mt-8 px-4" aria-labelledby="stamps-title">
        <div className="flex items-end justify-between gap-3">
          <h2 id="stamps-title" className="font-display text-3xl text-paper">{t("stampsTitle")}</h2>
        </div>

        {cities.length > 1 && (
          <div role="group" aria-label={t("filter")} className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {[{ slug: null, name: t("allCities") }, ...cities].map((c) => (
              <button
                key={c.slug ?? "all"}
                type="button"
                aria-pressed={city === c.slug}
                onClick={() => setCity(c.slug)}
                className="shrink-0 rounded-full border border-paper/30 px-4 py-1.5 text-sm font-semibold text-paper transition-colors aria-pressed:bg-sun aria-pressed:text-ink"
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        <div className="mt-5 grid gap-5">
          {places.map((place) => {
            const Emblem = emblems[place.emblem] ?? emblems.faro;
            return (
              <article key={place.slug} className="rounded-[18px] bg-paper p-4">
                <header className="mb-3">
                  <h3 className="font-display text-2xl leading-tight">{place.name}</h3>
                  <p className="text-sm text-muted">
                    {place.city.name} · {place.category}
                  </p>
                </header>
                <ul className="grid grid-cols-2 gap-3">
                  {place.offers.map((offer) => (
                    <li key={offer.id}>
                      <button
                        type="button"
                        onClick={() => setSelected({ place, offer })}
                        className={`relative flex h-full w-full flex-col items-start gap-2 rounded-xl border-[1.5px] border-dashed p-3 text-left transition-transform active:scale-[0.98] ${
                          offer.usedAt ? "border-ink/20 bg-paper-deep text-ink-soft" : "border-ink/45 bg-card"
                        }`}
                      >
                        <span className="relative grid h-14 w-14 place-items-center">
                          {offer.usedAt ? (
                            <span className="absolute -inset-2 -rotate-12 text-coral mix-blend-multiply">
                              <Stamp id={`used-${offer.id}`} text={`${t("used").toUpperCase()} · `} emblem={place.emblem} />
                            </span>
                          ) : (
                            <span className="grid h-14 w-14 place-items-center rounded-full border border-dashed border-ink/40 text-ink/70">
                              <svg viewBox="0 0 60 60" className="h-9 w-9" aria-hidden="true">
                                <Emblem />
                              </svg>
                            </span>
                          )}
                        </span>
                        <span className="text-[14px] font-semibold leading-snug">{offer.title}</span>
                        <span className="text-[12px] text-muted">
                          {offer.usedAt ? t("usedOn", { date: date.format(new Date(offer.usedAt)) }) : t("available")}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {/* ------------------------------------------------------ Extras */}
      <footer className="mt-10 grid gap-3 px-4 text-center text-sm text-paper/80">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(t("saveWhatsappText", { url }))}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mx-auto inline-flex h-12 items-center rounded-full bg-[#25d366] px-6 font-semibold text-[#08311a]"
        >
          {t("saveWhatsapp")}
        </a>
        <InstallHint />
        <p>{t("support", { code: view.code })}</p>
        {contactWhatsapp && (
          <a href={`https://wa.me/${contactWhatsapp}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            {t("lost")}
          </a>
        )}
      </footer>

      {selected && <VisaSheet selected={selected} onClose={() => setSelected(null)} verifyPin={verifyPin} redeem={redeem} />}
    </div>
  );
}

/* ====================================================================== */

type Step = "visa" | "pin" | "hold" | "stamping" | "done";

/** One perk as a visa, plus the whole redeem flow, inside a modal dialog */
function VisaSheet({
  selected,
  onClose,
  verifyPin,
  redeem,
}: {
  selected: Selected;
  onClose: () => void;
  verifyPin: Props["verifyPin"];
  redeem: Props["redeem"];
}) {
  const t = useTranslations("card");
  const locale = useLocale();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const { place, offer } = selected;
  const [step, setStep] = useState<Step>("visa");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [stampedAt, setStampedAt] = useState<string | null>(offer.usedAt);
  const date = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", { dateStyle: "long", timeZone: "UTC" });

  useEffect(() => {
    const d = dialog.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  const fail = (r: Extract<RedeemResult, { ok: false }>) => {
    setError(t(`errors.${r.reason}`));
    setPin("");
    setStep(r.reason === "pin" || r.reason === "locked" ? "pin" : "visa");
  };

  const press = async (digit: string) => {
    if (checking || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(null);
    if (next.length < 4) return;
    setChecking(true);
    try {
      const r = await verifyPin(offer.id, next);
      if (r.ok) setStep("hold");
      else fail(r);
    } catch {
      setError(t("errors.generic"));
      setPin("");
    } finally {
      setChecking(false);
    }
  };

  const stampIt = async () => {
    setStep("stamping");
    try {
      const r = await redeem(offer.id, pin);
      if (!r.ok) return fail(r);
      navigator.vibrate?.([30, 40, 60]);
      setStampedAt(r.redeemedAt);
      setStep("done");
      router.refresh();
    } catch {
      setError(t("errors.generic"));
      setStep("hold");
    }
  };

  const used = !!stampedAt;

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="visa-title"
      className="visa-sheet m-0 mt-auto max-h-[92svh] w-full max-w-none overflow-y-auto rounded-t-[28px] bg-paper p-0 text-ink backdrop:bg-ink/70 sm:mx-auto sm:mb-auto sm:max-w-[520px] sm:rounded-[28px]"
    >
      <div className="relative p-6">
        <button type="button" onClick={() => dialog.current?.close()} className="absolute right-4 top-4 rounded-full px-3 py-1 text-sm font-semibold underline underline-offset-4">
          {t("close")}
        </button>

        <p className="eyebrow text-reef-deep">
          {place.city.name} · {place.category}
        </p>
        <p className="mt-1 font-display text-xl">{place.name}</p>
        <h2 id="visa-title" className="mt-4 font-display text-[34px] leading-tight">{offer.title}</h2>
        {offer.terms && <p className="mt-2 text-ink-soft">{offer.terms}</p>}
        <p className="mt-3 text-sm text-muted">
          {offer.valueUsd > 0 && <>{t("value", { value: offer.valueUsd })} · </>}
          {offer.validUntil ? t("validUntil", { date: date.format(new Date(offer.validUntil)) }) : t("noEnd")}
        </p>
        {place.mapsUrl && step === "visa" && !used && (
          <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold underline underline-offset-4">
            {t("directions")} ↗
          </a>
        )}

        {error && (
          <p role="alert" className="mt-5 rounded-lg bg-coral/15 px-4 py-3 text-sm font-semibold text-coral-deep">
            {error}
          </p>
        )}

        {/* ---------------------------------------------- Already stamped */}
        {used && (step === "visa" || step === "done") && <LiveStamp at={stampedAt!} emblem={place.emblem} />}

        {/* ------------------------------------------------- Use the perk */}
        {!used && step === "visa" && (
          <button type="button" onClick={() => setStep("pin")} className="ticket mt-8 w-full justify-center">
            {t("useIt")}
          </button>
        )}

        {/* ------------------------------------------- PIN, by the staff */}
        {step === "pin" && (
          <div className="mt-6 rounded-2xl bg-ink p-5 text-paper">
            <p className="font-display text-2xl text-sun">{t("handOver")}</p>
            <p className="mt-1 text-sm text-paper/80">{t("handOverText")}</p>
            <p className="mt-5 text-sm font-semibold" id="pin-label">
              {t("pinLabel")}
            </p>
            <div className={`mt-2 flex justify-center gap-3 ${error ? "pin-shake" : ""}`} role="status" aria-labelledby="pin-label" aria-live="polite">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`grid h-14 w-12 place-items-center rounded-lg border-2 text-2xl ${pin[i] ? "border-sun bg-paper/10" : "border-paper/30"}`}>
                  {pin[i] ? "•" : ""}
                </span>
              ))}
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k, i) =>
                k === "" ? (
                  <span key={i} />
                ) : (
                  <button
                    key={k}
                    type="button"
                    disabled={checking}
                    onClick={() => (k === "del" ? setPin((p) => p.slice(0, -1)) : press(k))}
                    aria-label={k === "del" ? t("delete") : k}
                    className="h-16 rounded-xl bg-paper/10 font-display text-3xl transition-colors active:bg-sun active:text-ink disabled:opacity-50"
                  >
                    {k === "del" ? "⌫" : k}
                  </button>
                ),
              )}
            </div>
            {checking && <p className="mt-3 text-center text-sm text-paper/80">{t("checking")}</p>}
          </div>
        )}

        {/* ------------------------------------------ Press and hold */}
        {(step === "hold" || step === "stamping") && <HoldToStamp onDone={stampIt} busy={step === "stamping"} />}
      </div>
    </dialog>
  );
}

/** Press-and-hold button (≈0.9 s); a plain button is offered for assistive tech */
function HoldToStamp({ onDone, busy }: { onDone: () => void; busy: boolean }) {
  const t = useTranslations("card");
  const [holding, setHolding] = useState(false);
  const timer = useRef<number>(0);

  const start = () => {
    if (busy) return;
    setHolding(true);
    timer.current = window.setTimeout(() => {
      setHolding(false);
      onDone();
    }, 900);
  };
  const cancel = () => {
    clearTimeout(timer.current);
    setHolding(false);
  };

  return (
    <div className="mt-6 grid justify-items-center gap-4 text-center">
      <p className="font-display text-2xl">{busy ? t("stamping") : t("holdToStamp")}</p>
      <p className="text-sm text-muted">{t("holdHint")}</p>
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onPointerDown={start}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onContextMenu={(e) => e.preventDefault()}
        className={`hold-button relative grid h-40 w-40 touch-none select-none place-items-center rounded-full bg-ink text-paper ${holding ? "is-holding" : ""} ${busy ? "opacity-60" : ""}`}
      >
        <span className="hold-ring absolute inset-0 rounded-full" />
        <svg viewBox="0 0 56 96" className="h-20 w-auto" aria-hidden="true">
          <ellipse cx="28" cy="14" rx="16" ry="13" fill="#c08a52" />
          <rect x="21" y="24" width="14" height="40" rx="5" fill="#a87442" />
          <rect x="4" y="62" width="48" height="16" rx="3" fill="#f5efe3" />
          <rect x="6" y="78" width="44" height="8" rx="2" fill="#e0573a" />
        </svg>
      </button>
      <button type="button" onClick={onDone} disabled={busy} className="text-sm font-semibold underline underline-offset-4">
        {t("stampNow")}
      </button>
    </div>
  );
}

/** The ink stamp; while fresh it shows a ticking clock and shimmering foil */
function LiveStamp({ at, emblem }: { at: string; emblem: CardPlace["emblem"] }) {
  const t = useTranslations("card");
  const locale = useLocale();
  const [now, setNow] = useState(() => new Date());
  // A stamp from the last 30 minutes is "live": ticking clock + moving foil
  const live = now.getTime() - new Date(at).getTime() < 30 * 60 * 1000;
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [live]);

  const stampedOn = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Cancun" }).format(new Date(at));
  const clock = new Intl.DateTimeFormat(locale === "es" ? "es-MX" : "en-US", { timeStyle: "medium", timeZone: "America/Cancun" }).format(now);

  return (
    <div className="mt-6 grid justify-items-center gap-3 text-center">
      <div className="live-stamp w-44 -rotate-12 text-coral mix-blend-multiply">
        <Stamp id={`live-${at.replace(/\W/g, "")}`} text={`${t("used").toUpperCase()} · PUERTO MORELOS VIVE! · `} emblem={emblem} shape="double" />
      </div>
      <p className="font-display text-3xl">{t("done")}</p>
      <p className="text-muted">{t("usedOn", { date: stampedOn })}</p>
      {live && (
        <p className="holo-band mt-1 rounded-full px-4 py-1.5 font-semibold tabular-nums text-ink" aria-label={t("live")}>
          {t("live")} · {clock}
        </p>
      )}
    </div>
  );
}
