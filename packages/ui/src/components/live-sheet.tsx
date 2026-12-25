import { Drawer } from "@base-ui/react/drawer";
import { X } from "lucide-react";
import { type ReactNode, useEffect } from "react";

import { Button } from "./button";

/** Keeps `--kb`, the height the on-screen keyboard covers, on the document while `on`. */
function useKeyboardHeight(on: boolean) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!on || !view) return;
    const root = document.documentElement.style;
    const measure = () => root.setProperty("--kb", `${Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop))}px`);
    measure();
    view.addEventListener("resize", measure);
    view.addEventListener("scroll", measure);
    return () => {
      view.removeEventListener("resize", measure);
      view.removeEventListener("scroll", measure);
      root.removeProperty("--kb");
    };
  }, [on]);
}

/** The height of a `LiveSheet`, for the page to keep what it edits above it. */
export const LIVE_SHEET_HEIGHT = "calc((100dvh - var(--kb, 0px)) * 0.54)";

/**
 * A phone sheet for changing something that stays in view above it: no backdrop, the page behind keeps working,
 * and it stands on the keyboard when one is open. Swipe it down to close.
 */
export function LiveSheet({ open, onOpenChange, title, description, children }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; description?: string; children: ReactNode }) {
  useKeyboardHeight(open);
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} modal={false} disablePointerDismissal>
      <Drawer.Portal>
        <Drawer.Viewport className="pointer-events-none fixed inset-x-0 bottom-(--kb,0px) z-40 flex items-end">
          <Drawer.Popup
            style={{ height: LIVE_SHEET_HEIGHT }}
            className="pointer-events-auto relative flex w-full flex-col rounded-t-xl bg-surface-raised text-text shadow-sheet outline-none transition-transform duration-(--duration-sheet) ease-sheet [transform:translateY(var(--drawer-swipe-movement-y,0px))] data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)] data-swiping:select-none data-swiping:duration-0"
          >
            <div aria-hidden className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-border-strong/60" />
            <div className="shrink-0 px-5 pb-1 pt-2">
              <Drawer.Title className="pr-11 font-ceremony text-title">{title}</Drawer.Title>
              {description ? <Drawer.Description className="text-label text-text-muted">{description}</Drawer.Description> : null}
            </div>
            <Drawer.Content className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3">{children}</Drawer.Content>
            <Drawer.Close render={<Button variant="ghost" size="icon" aria-label={`Close ${title}`} className="absolute right-3 top-3 rounded-full text-text-muted" />}>
              <X className="size-5" aria-hidden />
            </Drawer.Close>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
