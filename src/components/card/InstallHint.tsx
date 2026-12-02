"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const noop = () => () => {};
const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () => matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * "Add to home screen": Android/Chrome gets a real install button (from
 * the beforeinstallprompt event); iPhone gets the two-tap instructions.
 * Hidden once the passport already runs as an installed app.
 */
export function InstallHint() {
  const t = useTranslations("card");
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const env = useSyncExternalStore(noop, () => (isStandalone() ? "app" : isIos() ? "ios" : "web"), () => "server");

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  if (env === "app" || env === "server") return null;

  if (event) {
    return (
      <button
        type="button"
        onClick={async () => {
          await event.prompt();
          setEvent(null);
        }}
        className="mx-auto inline-flex h-12 items-center rounded-full border border-paper/40 px-6 font-semibold text-paper"
      >
        {t("install")}
      </button>
    );
  }

  return env === "ios" ? <p className="mx-auto max-w-xs text-paper/80">{t("installIos")}</p> : null;
}
