import { AlertDialog as BaseAlertDialog } from "@base-ui/react/alert-dialog";
import { Drawer } from "@base-ui/react/drawer";
import { WIDE, useMediaQuery } from "@invite-me/ui/lib/hooks/use-media-query";
import { cn } from "@invite-me/ui/lib/utils";
import { X } from "lucide-react";
import type { ComponentProps, ReactNode, RefObject } from "react";

import { Button } from "./button";

/** Open state for `DialogContent`. It can be swiped away: down on a phone, to the right on a wide screen. */
export function Dialog(props: Omit<ComponentProps<typeof Drawer.Root>, "swipeDirection" | "snapPoints">) {
  const wide = useMediaQuery(WIDE);
  return <Drawer.Root {...props} swipeDirection={wide ? "right" : "down"} />;
}
export const DialogTrigger = Drawer.Trigger;
export const DialogClose = Drawer.Close;

const BACKDROP =
  "fixed inset-0 z-50 bg-overlay transition-opacity duration-(--duration-slow) ease-(--ease-out) data-[starting-style]:opacity-0 data-[ending-style]:opacity-0";

const WIDTH = { sm: "28rem", md: "28rem", lg: "36rem", xl: "60rem" } as const;

const MOVE = "transition-[transform,opacity,scale] duration-(--duration-sheet) ease-sheet data-swiping:select-none data-swiping:duration-0";
/** Phones: a bottom sheet that follows the finger. */
const BOTTOM =
  "max-md:max-h-[92dvh] max-md:w-full max-md:self-end max-md:rounded-t-xl max-md:shadow-sheet max-md:[transform:translateY(var(--drawer-swipe-movement-y,0px))] " +
  "max-md:data-starting-style:[transform:translateY(100%)] max-md:data-ending-style:[transform:translateY(100%)]";
/** Wide screens: a panel at the right edge, beside what it changes. */
const SIDE =
  "md:my-3 md:mr-3 md:ml-auto md:w-[min(100%-1.5rem,var(--dialog-w))] md:rounded-xl md:shadow-overlay md:[transform:translateX(var(--drawer-swipe-movement-x,0px))] " +
  "md:data-starting-style:[transform:translateX(calc(100%+1rem))] md:data-ending-style:[transform:translateX(calc(100%+1rem))]";
/** Wide screens: short questions and full-width pickers stand in the middle. */
const MIDDLE =
  "md:m-auto md:max-h-[min(90dvh,52rem)] md:w-[min(100%-2rem,var(--dialog-w))] md:rounded-xl md:shadow-overlay md:data-starting-style:scale-[0.97] md:data-starting-style:opacity-0 md:data-ending-style:scale-[0.97] md:data-ending-style:opacity-0";

/** Options, a form or a question: a bottom sheet on phones and a side panel on wide screens (`sm` and `xl` stand in the middle there). */
export function DialogContent({
  title,
  description,
  footer,
  size = "md",
  hideTitle,
  finalFocus,
  className,
  backdropClassName,
  children,
}: {
  title: string;
  description?: string;
  /** Sticky footer: the actions. */
  footer?: ReactNode;
  size?: keyof typeof WIDTH;
  /** Keep the title for screen readers only (for example a full preview). */
  hideTitle?: boolean;
  /** Where focus returns on close, for a dialog opened without a trigger. */
  finalFocus?: RefObject<HTMLElement | null>;
  className?: string;
  /** A lighter backdrop, for a panel whose effect has to stay visible behind it. */
  backdropClassName?: string;
  children: ReactNode;
}) {
  return (
    <Drawer.Portal>
      <Drawer.Backdrop className={cn(BACKDROP, backdropClassName)} />
      <Drawer.Viewport className="fixed inset-0 z-50 flex overflow-hidden">
        <Drawer.Popup
          className={cn("relative flex min-h-0 flex-col overflow-hidden bg-surface-raised text-text outline-none", MOVE, BOTTOM, size === "sm" || size === "xl" ? MIDDLE : SIDE, className)}
          style={{ ["--dialog-w" as string]: WIDTH[size] }}
          finalFocus={finalFocus}
        >
          <div aria-hidden className="mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-border-strong/60 md:hidden" />
          <div className={cn("shrink-0 px-5 pt-3 md:px-6 md:pt-6", hideTitle && "sr-only")}>
            <Drawer.Title className="pr-11 font-ceremony text-heading tracking-[-0.01em]">{title}</Drawer.Title>
            {description ? <Drawer.Description className="mt-1 text-label text-text-muted">{description}</Drawer.Description> : null}
          </div>
          <Drawer.Content className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 md:px-6", !footer && "pb-[max(1.25rem,env(safe-area-inset-bottom))]")}>{children}</Drawer.Content>
          {footer ? (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 md:px-6 md:pb-5">{footer}</div>
          ) : null}
          <Drawer.Close render={<Button variant="ghost" size="icon" aria-label="Close" className="absolute right-3 top-3 rounded-full text-text-muted md:top-5" />}>
            <X className="size-5" aria-hidden />
          </Drawer.Close>
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  );
}

/** A yes or no question: a bottom sheet on phones, in the middle of a wide screen. */
const POPUP =
  "fixed z-50 flex flex-col overflow-hidden bg-surface-raised text-text shadow-overlay outline-none " +
  "transition-[transform,translate,scale,opacity] duration-(--duration-slow) ease-(--ease-out) " +
  "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-xl max-md:data-[starting-style]:translate-y-full max-md:data-[ending-style]:translate-y-full " +
  "md:inset-auto md:left-1/2 md:top-1/2 md:w-[min(100%-2rem,28rem)] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-xl " +
  "md:data-[starting-style]:scale-[0.97] md:data-[starting-style]:opacity-0 md:data-[ending-style]:scale-[0.97] md:data-[ending-style]:opacity-0";

export const AlertDialog = BaseAlertDialog.Root;
export const AlertDialogTrigger = BaseAlertDialog.Trigger;

/** Confirmation for irreversible actions only. Prefer an Undo toast for anything that can be undone. */
export function AlertDialogContent({
  title,
  description,
  confirmLabel,
  onConfirm,
  loading,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  loading?: boolean;
}) {
  return (
    <BaseAlertDialog.Portal>
      <BaseAlertDialog.Backdrop className={BACKDROP} />
      <BaseAlertDialog.Popup className={POPUP}>
        <div className="grid gap-2 px-5 pt-5 md:px-6">
          <BaseAlertDialog.Title className="font-ceremony text-heading tracking-[-0.01em]">{title}</BaseAlertDialog.Title>
          <BaseAlertDialog.Description className="text-text-muted">{description}</BaseAlertDialog.Description>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-5 md:px-6 md:pb-5">
          <BaseAlertDialog.Close render={<Button variant="secondary" />}>Keep it</BaseAlertDialog.Close>
          <Button variant="danger" loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </BaseAlertDialog.Popup>
    </BaseAlertDialog.Portal>
  );
}
