"use client";

import type { ComponentProps } from "react";
import { Link as IntlLink } from "@/i18n/navigation";

/** Locale-aware link that triggers the page-turn transition by default */
export function Link(props: ComponentProps<typeof IntlLink>) {
  return <IntlLink transitionTypes={["page-turn"]} {...props} />;
}
