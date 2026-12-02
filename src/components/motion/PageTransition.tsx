import { ViewTransition } from "react";
import { MotionManager } from "./MotionManager";

/**
 * Wrap each page's content so route changes tagged "page-turn" (every
 * link made with our <Link>) play the sheet-turn animation in globals.css.
 * Must live in page.tsx, not in a layout: layouts persist across routes.
 * Also mounts the page's MotionManager.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition
      enter={{ "page-turn": "page-turn", default: "none" }}
      exit={{ "page-turn": "page-turn", default: "none" }}
      default="none"
    >
      <div>
        {children}
        <MotionManager />
      </div>
    </ViewTransition>
  );
}
