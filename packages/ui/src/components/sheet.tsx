import { Drawer } from "@base-ui/react/drawer";
import { cn } from "@invite-me/ui/lib/utils";
import { X } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

export type SheetSnapPoint = Drawer.Root.SnapPoint;

/**
 * A bottom sheet with a grab handle: swipe down or tap outside to close, Escape on a keyboard.
 * The phone surface for anything that would be a dialog on desktop (RSVP, details, the full-height
 * editor preview). `snapPoints` (fractions of the viewport, px or rem) let it rest at a peek and
 * open to full height. Use `Dialog` instead when the content is a short form on every size.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  hideTitle,
  snapPoints,
  footer,
  className,
  bodyClassName,
  closeLabel = "Close",
  style,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  /** Keep the title for screen readers only (a full-height preview). */
  hideTitle?: boolean;
  snapPoints?: SheetSnapPoint[];
  /** Sticky actions at the bottom of the sheet. */
  footer?: ReactNode;
  /** On the popup: lets a guest preset re-theme the sheet through its tone class. */
  className?: string;
  bodyClassName?: string;
  /** The close button's accessible name, for a sheet in another language. */
  closeLabel?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} snapPoints={snapPoints}>
      <Drawer.Portal>
        <Drawer.Backdrop className="fixed inset-0 z-(--z-modal) min-h-dvh bg-overlay opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-(--duration-sheet) ease-sheet data-swiping:duration-0 data-starting-style:opacity-0 data-ending-style:opacity-0" />
        <Drawer.Viewport className="fixed inset-0 z-(--z-modal) flex items-end justify-center">
          <Drawer.Popup
            style={style}
            className={cn(
              "relative flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col rounded-t-xl border border-b-0 border-border bg-surface-raised text-text shadow-sheet outline-none",
              "[transform:translateY(calc(var(--drawer-snap-point-offset,0px)+var(--drawer-swipe-movement-y)))] transition-transform duration-(--duration-sheet) ease-sheet",
              "data-swiping:select-none data-starting-style:[transform:translateY(100%)] data-ending-style:[transform:translateY(100%)]",
              className,
            )}
          >
            <div className="shrink-0 touch-none select-none px-5 pt-2.5 pb-3">
              <div aria-hidden className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border-strong" />
              <div className={cn("flex items-start justify-between gap-3", hideTitle && "sr-only")}>
                <div className="min-w-0">
                  <Drawer.Title className="text-title font-semibold">{title}</Drawer.Title>
                  {description ? <Drawer.Description className="mt-0.5 text-text-muted">{description}</Drawer.Description> : null}
                </div>
              </div>
              <Drawer.Close
                aria-label={closeLabel}
                className="absolute right-2 top-2 grid size-11 place-items-center rounded-md text-text-muted hover:bg-sunken hover:text-text"
              >
                <X className="size-5" strokeWidth={1.75} aria-hidden />
              </Drawer.Close>
            </div>
            <Drawer.Content className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]", bodyClassName)}>
              {children}
            </Drawer.Content>
            {footer ? (
              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-border px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{footer}</div>
            ) : null}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
